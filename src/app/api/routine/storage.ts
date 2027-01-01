import { cookies } from "next/headers";
import type { ApiEnvelope, AuthData } from "@/lib/types";
import { siteUrl } from "@/lib/site";

const base = (process.env.API_BASE_URL || "http://localhost:4000/api/v1").replace(/\/$/, "");
const guestCookie = "emmac_routine_guest";
const cookieOptions = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
};

export const privateHeaders = { "Cache-Control": "private, no-store" };

export function fromStorefront(request: Request) {
  const origin = request.headers.get("origin");
  return (
    !origin ||
    request.headers.get("sec-fetch-site") === "same-origin" ||
    origin === new URL(request.url).origin ||
    origin === siteUrl
  );
}

export async function readBody(request: Request, maxBytes: number) {
  const reader = request.body?.getReader();
  if (!reader) return undefined;
  const decoder = new TextDecoder();
  let raw = "";
  let bytes = 0;
  while (true) {
    const { value, done } = await reader.read();
    if (done) return raw + decoder.decode();
    bytes += value.byteLength;
    if (bytes > maxBytes) {
      await reader.cancel();
      return undefined;
    }
    raw += decoder.decode(value, { stream: true });
  }
}

export async function routineStorage(renewGuest = false) {
  const jar = await cookies();
  let guest = jar.get(guestCookie)?.value;
  if (!guest || !/^[a-f0-9]{64}$/.test(guest)) {
    guest = Array.from(crypto.getRandomValues(new Uint8Array(32)), (byte) =>
      byte.toString(16).padStart(2, "0"),
    ).join("");
    renewGuest = true;
  }
  if (renewGuest) jar.set(guestCookie, guest, { ...cookieOptions, maxAge: 60 * 60 * 24 * 400 });

  let token = jar.get("emmac_access")?.value;
  let refresh = jar.get("emmac_refresh")?.value;

  function send(path: string, method: string, body?: string) {
    const headers = new Headers({ "X-Routine-Guest": guest! });
    if (process.env.EMMAC_API_KEY) headers.set("X-API-Key", process.env.EMMAC_API_KEY);
    if (token || refresh) headers.set("Authorization", `Bearer ${token ?? "expired"}`);
    if (body !== undefined) headers.set("Content-Type", "application/json");
    return fetch(`${base}/routine/chats${path}`, {
      method,
      body,
      headers,
      cache: "no-store",
      signal: AbortSignal.timeout(8_000),
    });
  }

  return async (path: string, method = "GET", body?: string) => {
    const upstream = await send(path, method, body);
    if (upstream.status !== 401 || !refresh) return upstream;
    const renewed = await fetch(`${base}/auth/refresh`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(process.env.EMMAC_API_KEY ? { "X-API-Key": process.env.EMMAC_API_KEY } : {}),
      },
      body: JSON.stringify({ refreshToken: refresh }),
      cache: "no-store",
      signal: AbortSignal.timeout(8_000),
    });
    if (!renewed.ok) return upstream;
    const result = (await renewed.json()) as ApiEnvelope<AuthData>;
    if (!result.success) return upstream;
    token = result.data.tokens.accessToken;
    refresh = result.data.tokens.refreshToken;
    jar.set("emmac_access", token, { ...cookieOptions, maxAge: 900 });
    jar.set("emmac_refresh", refresh, { ...cookieOptions, maxAge: 60 * 60 * 24 * 30 });
    return send(path, method, body);
  };
}
