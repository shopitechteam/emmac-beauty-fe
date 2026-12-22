import { NextResponse, type NextRequest } from "next/server";

/**
 * Category pages moved from /shop?category=skincare to /shop/skincare.
 * Old links, bookmarks and search results get a permanent (308) redirect,
 * keeping any other filters: /shop?category=skincare&sort=price_asc →
 * /shop/skincare?sort=price_asc.
 */
export function proxy(request: NextRequest) {
  const category = request.nextUrl.searchParams.get("category");
  if (!category) return NextResponse.next();
  const url = request.nextUrl.clone();
  url.searchParams.delete("category");
  url.pathname = `/shop/${encodeURIComponent(category)}`;
  return NextResponse.redirect(url, 308);
}

export const config = { matcher: "/shop" };
