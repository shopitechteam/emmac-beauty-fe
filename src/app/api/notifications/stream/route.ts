import { cookies } from "next/headers";
import { forwardedClientIP } from "@/lib/proxy-security";

const base = (process.env.API_BASE_URL || "http://localhost:4000/api/v1").replace(/\/$/, "");

// Hosts that limit how long a request may run: the browser reopens the stream.
export const maxDuration = 300;

/**
 * Passes the API's live notifications on to the browser, adding the API key
 * and the customer's token here so that neither is exposed to the page.
 *
 * An expired token answers 401 and is not renewed here: the page renews its
 * session and opens the stream again, so only one place rotates tokens.
 */
export async function GET(request: Request) {
  const token = (await cookies()).get("emmac_access")?.value;
  if (!token) return new Response(null, { status: 401 });
  const headers = new Headers({
    ...forwardedClientIP(request),
    Accept: "text/event-stream",
    Authorization: `Bearer ${token}`,
  });
  if (process.env.EMMAC_API_KEY) headers.set("X-API-Key", process.env.EMMAC_API_KEY);
  try {
    const upstream = await fetch(`${base}/notifications/stream`, {
      headers,
      cache: "no-store",
      signal: request.signal,
    });
    if (!upstream.ok || !upstream.body) {
      await upstream.body?.cancel();
      return new Response(null, { status: upstream.ok ? 502 : upstream.status });
    }
    return new Response(upstream.body, {
      headers: {
        "Content-Type": "text/event-stream",
        // no-transform keeps compression from holding events back.
        "Cache-Control": "no-store, no-transform",
        "X-Accel-Buffering": "no",
      },
    });
  } catch {
    return new Response(null, { status: 503 });
  }
}
