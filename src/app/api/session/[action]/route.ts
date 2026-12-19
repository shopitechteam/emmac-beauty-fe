import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import type { ApiEnvelope, AuthData } from "@/lib/types";
const base = (process.env.API_BASE_URL || "http://localhost:4000/api/v1").replace(/\/$/, "");
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ action: string }> },
) {
  const { action } = await params;
  const jar = await cookies();
  if (action === "logout") {
    const refresh = jar.get("emmac_refresh")?.value;
    if (refresh) {
      try {
        await fetch(`${base}/auth/logout`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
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
  if (!["login", "register"].includes(action))
    return NextResponse.json(
      { success: false, error: { code: "NOT_FOUND", message: "Route not found" } },
      { status: 404 },
    );
  try {
    const upstream = await fetch(`${base}/auth/${action}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(process.env.EMMAC_API_KEY ? { "X-API-Key": process.env.EMMAC_API_KEY } : {}),
      },
      body: await request.text(),
      cache: "no-store",
    });
    const data = (await upstream.json()) as ApiEnvelope<AuthData>;
    if (!upstream.ok || !data.success) return NextResponse.json(data, { status: upstream.status });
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
      { status: upstream.status },
    );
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
  _request: NextRequest,
  { params }: { params: Promise<{ action: string }> },
) {
  const { action } = await params;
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
  const headers = () => ({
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
          ...(process.env.EMMAC_API_KEY ? { "X-API-Key": process.env.EMMAC_API_KEY } : {}),
        },
        body: JSON.stringify({ refreshToken: refresh }),
        cache: "no-store",
      });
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
