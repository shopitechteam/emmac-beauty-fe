import { buildFaq, type DeliveryInfo } from "@/lib/faq";
import { getPublic } from "@/lib/server-api";
import { absoluteUrl, business, categoryPath, siteDescription, siteLegalName } from "@/lib/site";
import type { CatalogFacets, Category } from "@/lib/types";

// Regenerated at most once an hour.
export const revalidate = 3600;

/**
 * /llms.txt: a plain-language summary of the shop for AI assistants and
 * answer engines (https://llmstxt.org). Built from the same facts, categories
 * and FAQ answers as the pages, so it never contradicts the site.
 */
export async function GET() {
  const [facets, categories, delivery] = await Promise.all([
    getPublic<CatalogFacets>("products/facets"),
    getPublic<Category[]>("categories"),
    getPublic<DeliveryInfo>("delivery-options"),
  ]);
  const details = new Map((categories ?? []).map((category) => [category.slug, category]));
  const topLevel = (facets?.categories ?? []).filter(
    (category) => category.level === 1 && category.count > 0,
  );
  const brands = (facets?.brands ?? []).filter((brand) => brand.count > 0);
  const faq = buildFaq(delivery).flatMap((section) => section.items);

  const lines = [
    `# ${siteLegalName}`,
    "",
    `> ${siteDescription}`,
    "",
    "## Key facts",
    "",
    `- Shop: ${siteLegalName}, ${business.streetAddress}, ${business.locality}, ${business.countryName}`,
    `- Sells: ${
      topLevel.length
        ? topLevel.map((category) => category.name.toLowerCase()).join(", ")
        : "skincare, makeup and everyday beauty essentials"
    }${facets?.total ? ` (${facets.total} products online)` : ""}`,
    `- Prices: Kenyan shillings (${business.currency})`,
    `- Payment: ${business.paymentAccepted.join("; ")}`,
    `- Opening hours: ${business.openingHours.label}`,
    "- Delivery: free around Nyahururu; KSh 200 (free from KSh 1,500) to Nyeri, Nakuru, Rumuruti, Ol Kalou and Gilgil; KSh 350 courier elsewhere in Kenya on orders of KSh 5,000 or more; free pickup from the shop",
    `- Website: ${absoluteUrl("/")}`,
    "",
    "## Main pages",
    "",
    `- [Shop all products](${absoluteUrl("/shop")}): the full catalogue with prices and stock`,
    `- [Find your skincare routine](${absoluteUrl("/routine")}): a short skin guide that suggests a routine and products`,
    `- [Delivery, payment and order FAQs](${absoluteUrl("/faq")})`,
    `- [About Emmac](${absoluteUrl("/about")}): who we are and how we choose products`,
    "",
  ];
  if (topLevel.length) {
    lines.push("## Categories", "");
    for (const category of topLevel) {
      const description = details.get(category.slug)?.description?.trim();
      lines.push(
        `- [${category.name}](${absoluteUrl(categoryPath(category.slug))})${description ? `: ${description}` : ""}`,
      );
    }
    lines.push("");
  }
  if (brands.length) {
    lines.push("## Brands", "");
    for (const brand of brands) {
      lines.push(
        `- [${brand.name}](${absoluteUrl(`/shop?brand=${encodeURIComponent(brand.slug)}`)})`,
      );
    }
    lines.push("");
  }
  lines.push("## Frequently asked questions", "");
  for (const item of faq) lines.push(`### ${item.q}`, "", item.a, "");
  lines.push(`Full product list: ${absoluteUrl("/sitemap.xml")}`, "");

  return new Response(lines.join("\n"), {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
