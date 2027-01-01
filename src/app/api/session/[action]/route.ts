import { randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import type { ApiEnvelope, AuthData } from "@/lib/types";
import { forwardedClientIP, fromStorefront } from "@/lib/proxy-security";
const base = (process.env.API_BASE_URL || "http://localhost:4000/api/v1").replace(/\/$/, "");
const nonceCookie = "emmac_google_nonce";
const nonceOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/api/session",
};
const privateHeaders = { "Cache-Control": "private, no-store" };

function googleError(status: number, code: string, message: string) {
  return NextResponse.json(
    { success: false, error: { code, message } },
    { status, headers: privateHeaders },
  );
}

function isGoogleRequest(request: NextRequest) {
  return Boolean(
    request.headers.get("origin") &&
    request.headers.get("content-type")?.split(";")[0] === "application/json",
  );
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ action: string }> },
) {
  if (!fromStorefront(request))
    return googleError(403, "FORBIDDEN", "Start this request from the Emmac website.");
  const { action } = await params;
  const clientIP = forwardedClientIP(request);
  const jar = await cookies();
  if (action === "logout") {
    const refresh = jar.get("emmac_refresh")?.value;
    if (refresh) {
      try {
        await fetch(`${base}/auth/logout`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...clientIP,
            ...(process.env.EMMAC_API_KEY ? { "X-API-Key": process.env.EMMAC_API_KEY } : {}),
          },
          body: JSON.stringify({ refreshToken: refresh }),
        });
      } catch {}
    }
    const response = NextResponse.json({ success: true, data: null });
    response.cookies.delete("emmac_access");
    response.cookies.delete("emmac_refresh");
    return response;
  }
  if (!["login", "register", "google", "google-password"].includes(action))
    return NextResponse.json(
      { success: false, error: { code: "NOT_FOUND", message: "Route not found" } },
      { status: 404 },
    );
  try {
    const isGoogle = action === "google" || action === "google-password";
    const headers = new Headers({ "Content-Type": "application/json", ...clientIP });
    if (process.env.EMMAC_API_KEY) headers.set("X-API-Key", process.env.EMMAC_API_KEY);
    let body: string;
    if (isGoogle) {
      if (!isGoogleRequest(request))
        return googleError(403, "FORBIDDEN", "Start Google sign-in from the Emmac website.");
      if (Number(request.headers.get("content-length")) > 12_000)
        return googleError(413, "PAYLOAD_TOO_LARGE", "Google sign-in could not be read.");
      const nonce = jar.get(nonceCookie)?.value;
      if (!nonce)
        return googleError(
          400,
          "GOOGLE_EXPIRED",
          "Google sign-in expired. Reload the page and try again.",
        );
      const raw = await request.text();
      if (raw.length > 12_000)
        return googleError(413, "PAYLOAD_TOO_LARGE", "Google sign-in could not be read.");
      const input: unknown = JSON.parse(raw);
      if (
        typeof input !== "object" ||
        input === null ||
        !("idToken" in input) ||
        typeof input.idToken !== "string"
      )
        return googleError(400, "INVALID_GOOGLE_CREDENTIAL", "Start Google sign-in again.");
      body = JSON.stringify({ ...input, nonce });
      if (action === "google-password") {
        const access = jar.get("emmac_access")?.value;
        if (!access) return googleError(401, "UNAUTHORIZED", "Sign in again to continue.");
        headers.set("Authorization", `Bearer ${access}`);
      }
    } else {
      body = await request.text();
    }
    const upstream = await fetch(`${base}/auth/${action}`, {
      method: "POST",
      headers,
      body,
      cache: "no-store",
    });
    const retryAfter = upstream.headers.get("Retry-After");
    const responseHeaders = {
      ...privateHeaders,
      ...(retryAfter ? { "Retry-After": retryAfter } : {}),
    };
    if (action === "google-password") {
      const result = NextResponse.json(await upstream.json(), {
        status: upstream.status,
        headers: responseHeaders,
      });
      if (upstream.ok) result.cookies.set(nonceCookie, "", { ...nonceOptions, maxAge: 0 });
      return result;
    }
    const data = (await upstream.json()) as ApiEnvelope<AuthData>;
    if (!upstream.ok || !data.success)
      return NextResponse.json(data, { status: upstream.status, headers: responseHeaders });
    const guestCart = jar.get("emmac_cart")?.value;
    if (guestCart) {
      try {
        await fetch(`${base}/cart/merge`, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${data.data.tokens.accessToken}`,
            "X-Cart-Token": guestCart,
            ...(process.env.EMMAC_API_KEY ? { "X-API-Key": process.env.EMMAC_API_KEY } : {}),
          },
          cache: "no-store",
        });
      } catch {
        /* The account remains usable if cart merge is temporarily unavailable. */
      }
    }
    const response = NextResponse.json(
      { success: true, data: { user: data.data.user } },
      { status: upstream.status, headers: privateHeaders },
    );
    if (action === "google") response.cookies.set(nonceCookie, "", { ...nonceOptions, maxAge: 0 });
    const cookie = {
      httpOnly: true,
      sameSite: "lax" as const,
      secure: process.env.NODE_ENV === "production",
      path: "/",
    };
    response.cookies.set("emmac_access", data.data.tokens.accessToken, {
      ...cookie,
      maxAge: 60 * 15,
    });
    response.cookies.set("emmac_refresh", data.data.tokens.refreshToken, {
      ...cookie,
      maxAge: 60 * 60 * 24 * 30,
    });
    return response;
  } catch {
    return NextResponse.json(
      {
        success: false,
        error: { code: "API_UNAVAILABLE", message: "The store is temporarily unavailable." },
      },
      { status: 503 },
    );
  }
}
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ action: string }> },
) {
  const { action } = await params;
  if (action === "google") {
    const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
    if (!clientId) return googleError(503, "GOOGLE_UNAVAILABLE", "Google sign-in is unavailable.");
    const jar = await cookies();
    const existing = jar.get(nonceCookie)?.value;
    const nonce = existing ?? randomBytes(32).toString("base64url");
    const response = NextResponse.json(
      { success: true, data: { clientId, nonce } },
      { headers: privateHeaders },
    );
    if (!existing) response.cookies.set(nonceCookie, nonce, { ...nonceOptions, maxAge: 900 });
    return response;
  }
  if (action !== "me")
    return NextResponse.json(
      { success: false, error: { code: "NOT_FOUND", message: "Route not found" } },
      { status: 404 },
    );
  const jar = await cookies();
  let token = jar.get("emmac_access")?.value;
  const refresh = jar.get("emmac_refresh")?.value;
  if (!token && !refresh)
    return NextResponse.json(
      { success: false, error: { code: "UNAUTHORIZED", message: "Please sign in" } },
      { status: 401 },
    );
  const clientIP = forwardedClientIP(request);
  const headers = () => ({
    ...clientIP,
    Authorization: `Bearer ${token}`,
    ...(process.env.EMMAC_API_KEY ? { "X-API-Key": process.env.EMMAC_API_KEY } : {}),
  });
  try {
    let upstream = await fetch(`${base}/auth/me`, { headers: headers(), cache: "no-store" });
    let newTokens: AuthData["tokens"] | undefined;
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
      if (renewed.status === 429) {
        return NextResponse.json(await renewed.json(), {
          status: 429,
          headers: { ...privateHeaders, "Retry-After": renewed.headers.get("Retry-After") ?? "60" },
        });
      }
      if (renewed.ok) {
        const value = (await renewed.json()) as ApiEnvelope<AuthData>;
        if (value.success) {
          newTokens = value.data.tokens;
          token = newTokens.accessToken;
          upstream = await fetch(`${base}/auth/me`, { headers: headers(), cache: "no-store" });
        }
      }
    }
    const response = new NextResponse(await upstream.text(), {
      status: upstream.status,
      headers: { "Content-Type": "application/json" },
    });
    if (newTokens) {
      const cookie = {
        httpOnly: true,
        sameSite: "lax" as const,
        secure: process.env.NODE_ENV === "production",
        path: "/",
      };
      response.cookies.set("emmac_access", newTokens.accessToken, { ...cookie, maxAge: 900 });
      response.cookies.set("emmac_refresh", newTokens.refreshToken, {
        ...cookie,
        maxAge: 60 * 60 * 24 * 30,
      });
    }
    return response;
  } catch {
    return NextResponse.json(
      {
        success: false,
        error: { code: "API_UNAVAILABLE", message: "The store is temporarily unavailable." },
      },
      { status: 503 },
    );
  }
}
