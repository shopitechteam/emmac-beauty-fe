import { forwardedClientIP, fromStorefront } from "@/lib/proxy-security";
import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
const base = (process.env.API_BASE_URL || "http://localhost:4000/api/v1").replace(/\/$/, "");
const allowed =
  /^(reviews(?:\/product\/[a-f0-9]{24}(?:\/(?:stats|eligibility))?|\/[a-f0-9]{24}\/(?:like|dislike))?|uploads\/reviews\/sign|products(?:\/[a-z0-9-]+)?|categories(?:\/tree|\/[a-z0-9-]+)?|brands(?:\/[a-z0-9-]+)?|delivery-options|notifications(?:\/(?:unread-count|read|preferences))?|stock-alerts(?:\/[a-f0-9]{24})?|cart(?:\/items(?:\/[a-z0-9]+)?|\/merge)?|orders(?:\/[A-Za-z0-9-]+(?:\/payment\/verify|\/cancel|\/receipt)?)?|auth(?:\/me|\/password|\/addresses(?:\/[a-f0-9]{24})?))$/;
async function proxy(request: NextRequest, context: { params: Promise<{ path: string[] }> }) {
  const { path } = await context.params;
  const route = path.join("/");
  if (!allowed.test(route))
    return NextResponse.json(
      { success: false, error: { code: "NOT_FOUND", message: "Route not found" } },
      { status: 404 },
    );
  if (!["GET", "HEAD"].includes(request.method) && !fromStorefront(request))
    return NextResponse.json(
      {
        success: false,
        error: { code: "FORBIDDEN", message: "Start this request from the Emmac website." },
      },
      { status: 403, headers: { "Cache-Control": "no-store" } },
    );
  const clientIP = forwardedClientIP(request);
  const jar = await cookies();
  const headers = new Headers(clientIP);
  if (process.env.EMMAC_API_KEY) headers.set("X-API-Key", process.env.EMMAC_API_KEY);
  if (jar.get("emmac_access")?.value)
    headers.set("Authorization", `Bearer ${jar.get("emmac_access")!.value}`);
  if (jar.get("emmac_cart")?.value) headers.set("X-Cart-Token", jar.get("emmac_cart")!.value);
  if (request.headers.get("content-type"))
    headers.set("Content-Type", request.headers.get("content-type")!);
  if (request.headers.get("idempotency-key"))
    headers.set("Idempotency-Key", request.headers.get("idempotency-key")!);
  const url = `${base}/${route}${request.nextUrl.search}`;
  const body = ["GET", "HEAD"].includes(request.method) ? undefined : await request.text();
  try {
    let upstream = await fetch(url, { method: request.method, headers, body, cache: "no-store" });
    let renewedTokens: { accessToken: string; refreshToken: string } | undefined;
    const refresh = jar.get("emmac_refresh")?.value;
    if (upstream.status === 401 && refresh) {
      const renewed = await fetch(`${base}/auth/refresh`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...clientIP,
          ...(process.env.EMMAC_API_KEY ? { "X-API-Key": process.env.EMMAC_API_KEY } : {}),
        },
        body: JSON.stringify({ refreshToken: refresh }),
        cache: "no-store",
      });
      if (renewed.status === 429)
        return NextResponse.json(await renewed.json(), {
          status: 429,
          headers: {
            "Cache-Control": "no-store",
            "Retry-After": renewed.headers.get("Retry-After") ?? "60",
          },
        });
      if (renewed.ok) {
        const value = await renewed.json();
        if (value.success && value.data?.tokens) {
          renewedTokens = value.data.tokens;
          headers.set("Authorization", `Bearer ${renewedTokens!.accessToken}`);
          upstream = await fetch(url, { method: request.method, headers, body, cache: "no-store" });
        }
      }
    }
    const retryAfter = upstream.headers.get("Retry-After");
    // Set on a file, such as a receipt: the browser saves it under this name.
    const disposition = upstream.headers.get("Content-Disposition");
    const response = new NextResponse(await upstream.arrayBuffer(), {
      status: upstream.status,
      headers: {
        "Content-Type": upstream.headers.get("content-type") || "application/json",
        ...(disposition
          ? { "Content-Disposition": disposition, "Cache-Control": "private, no-store" }
          : {}),
        ...(retryAfter ? { "Retry-After": retryAfter, "Cache-Control": "no-store" } : {}),
      },
    });
    if (renewedTokens) {
      const cookie = {
        httpOnly: true,
        sameSite: "lax" as const,
        secure: process.env.NODE_ENV === "production",
        path: "/",
      };
      response.cookies.set("emmac_access", renewedTokens.accessToken, { ...cookie, maxAge: 900 });
      response.cookies.set("emmac_refresh", renewedTokens.refreshToken, {
        ...cookie,
        maxAge: 60 * 60 * 24 * 30,
      });
    }
    const cartToken = upstream.headers.get("X-Cart-Token");
    if (cartToken)
      response.cookies.set("emmac_cart", cartToken, {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        maxAge: 60 * 60 * 24 * 30,
        path: "/",
      });
    return response;
  } catch {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "API_UNAVAILABLE",
          message: "The store is temporarily unavailable. Please try again.",
        },
      },
      { status: 503 },
    );
  }
}
export { proxy as GET, proxy as POST, proxy as PUT, proxy as PATCH, proxy as DELETE };
