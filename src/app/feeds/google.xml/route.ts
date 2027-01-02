import { connection } from "next/server";
import { getAllProductDetails } from "@/lib/catalog";
import { merchantFeed } from "@/lib/merchant-feed";
import { getPublicResource } from "@/lib/server-api";
import type { Category } from "@/lib/types";

// Reading the whole catalogue live is the shop's heaviest request, so the
// result is kept for a while and shared. Google usually fetches it once a day.
const KEEP_MS = 10 * 60 * 1000;
let kept: { until: number; xml: Promise<string> } | undefined;

async function build() {
  const [products, categories] = await Promise.all([
    getAllProductDetails(),
    getPublicResource<Category[]>("categories"),
  ]);
  return merchantFeed(products, categories ?? []).xml;
}

/**
 * /feeds/google.xml: the product feed for Google Merchant Center. If any part
 * of the catalogue cannot be read it answers 503 rather than a short feed,
 * because Google would take the missing products as withdrawn.
 */
export async function GET() {
  await connection();
  if (!kept || kept.until < Date.now()) {
    const entry = { until: Date.now() + KEEP_MS, xml: build() };
    kept = entry;
    entry.xml.catch(() => {
      if (kept === entry) kept = undefined;
    });
  }
  try {
    return new Response(await kept.xml, {
      headers: {
        "Content-Type": "application/xml; charset=utf-8",
        "X-Robots-Tag": "noindex",
      },
    });
  } catch (error) {
    console.error("Product feed failed", error);
    return new Response("The product feed is not available right now.\n", {
      status: 503,
      headers: { "Retry-After": "600" },
    });
  }
}
