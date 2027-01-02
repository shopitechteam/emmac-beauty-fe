import { plainText, truncate } from "./seo";
import {
  activeVariants,
  categoryTrail,
  displayName,
  optionLabel,
  variantDetails,
  variantPath,
} from "./product-facts";
import { absoluteUrl, business, siteLegalName, siteUrl } from "./site";
import type { Category, Product, Variant } from "./types";

/** Shelves whose products need a person to check Google's health rules before they are advertised. */
const healthCategories = new Set(["vitamins-supplements"]);

const escapeXml = (value: string) =>
  value
    // Control characters are not allowed in XML at all, escaped or not.
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g, "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

/**
 * Why an option is left out of the feed, or null when it can go in. Google
 * rejects placeholder pictures and needs a date for back orders, which the
 * catalogue does not hold.
 */
export function feedExclusion(variant: Variant) {
  const image = variant.imageUrls?.[0];
  if (!image) return "no picture";
  if (image.includes("/products/seed/")) return "demo product";
  if (!(variant.price > 0)) return "no price";
  if (variant.stock <= 0 && variant.isOnRequest) return "on request";
  return null;
}

/** One <item> per option on sale, from the same facts as the product page. */
function feedItem(p: Product, variant: Variant, trail: Category[]) {
  const price = (amount: number) => `${amount.toFixed(2)} ${business.currency}`;
  const label = optionLabel(variant);
  const [image, ...moreImages] = variant.imageUrls;
  const onSale = variant.compareAtPrice > variant.price;
  const fields: Array<[string, string | undefined]> = [
    // The option's id: it stays the same when staff rename a product or change a SKU.
    ["g:id", variant.id],
    ["g:item_group_id", activeVariants(p).length > 1 ? p.id : undefined],
    ["g:title", truncate(label ? `${displayName(p)} – ${label}` : displayName(p), 150)],
    [
      "g:description",
      truncate(plainText(p.description || p.shortDescription || "") || displayName(p), 5000),
    ],
    ["g:link", absoluteUrl(variantPath(p, variant))],
    ["g:image_link", image],
    ...moreImages.slice(0, 10).map((url): [string, string] => ["g:additional_image_link", url]),
    ["g:availability", variant.stock > 0 ? "in_stock" : "out_of_stock"],
    ["g:price", price(onSale ? variant.compareAtPrice : variant.price)],
    ["g:sale_price", onSale ? price(variant.price) : undefined],
    ["g:condition", "new"],
    ["g:brand", p.brand],
    ["g:gtin", variant.gtin],
    ["g:product_type", trail.map((category) => category.name).join(" > ")],
    ...Object.entries(variantDetails(variant)).map(([name, value]): [string, string] => [
      `g:${name}`,
      value,
    ]),
    [
      "g:custom_label_0",
      trail.some((category) => healthCategories.has(category.slug)) ? "health-review" : undefined,
    ],
  ];
  const lines = fields.flatMap(([name, value]) =>
    value ? [`      <${name}>${escapeXml(value)}</${name}>`] : [],
  );
  return `    <item>\n${lines.join("\n")}\n    </item>`;
}

export function merchantFeed(products: Product[], categories: Category[]) {
  const excluded: Record<string, number> = {};
  const items: string[] = [];
  for (const product of products) {
    const trail = categoryTrail(categories, product.category?.id);
    for (const variant of activeVariants(product)) {
      const reason = feedExclusion(variant);
      if (reason) excluded[reason] = (excluded[reason] ?? 0) + 1;
      else items.push(feedItem(product, variant, trail));
    }
  }
  const summary = Object.entries(excluded).map(([reason, count]) => `${count} ${reason}`);
  const xml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    `<!-- ${items.length} offers. Left out: ${summary.join(", ") || "none"}. -->`,
    '<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0">',
    "  <channel>",
    `    <title>${escapeXml(siteLegalName)}</title>`,
    `    <link>${escapeXml(siteUrl)}</link>`,
    "    <description>Products on sale, by option.</description>",
    ...items,
    "  </channel>",
    "</rss>",
    "",
  ].join("\n");
  return { xml, offers: items.length, excluded };
}
