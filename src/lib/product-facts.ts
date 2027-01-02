import { money, siteUrl } from "./site";
import type { Category, Product, Variant } from "./types";

/**
 * What a product is, worked out once. The product page, its structured data and
 * the Merchant Center feed all read from here, so they cannot disagree.
 */

/** "CeraVe Cream" stays as is; "Pawpaw" becomes "Pawpaw by Coi". */
export function displayName(p: Product) {
  return p.brand && !p.name.toLowerCase().includes(p.brand.toLowerCase())
    ? `${p.name} by ${p.brand}`
    : p.name;
}

export function activeVariants(p: Product) {
  return p.variants?.filter((variant) => variant.isActive) ?? [];
}

/** "30 ml", "Ruby Red · 5 g", or "" when the option has no attributes. */
export function optionLabel(variant: Variant) {
  return (variant.attributes ?? [])
    .map((attribute) => attribute.value)
    .filter(Boolean)
    .join(" · ");
}

/** What the page opens on: the cheapest option in stock, or else the first one. */
export function defaultVariant(variants: Variant[]) {
  return (
    variants
      .filter((variant) => variant.isOnRequest || variant.stock > 0)
      .sort((a, b) => a.price - b.price)[0] ?? variants[0]
  );
}

/**
 * The address that opens one option already chosen. It uses the option's id,
 * which stays the same when staff rename it or change its SKU. Products with a
 * single option keep their plain address.
 */
export function variantPath(p: Product, variant: Variant) {
  const path = `/products/${p.slug}`;
  return activeVariants(p).length > 1 ? `${path}?variant=${variant.id}` : path;
}

export function productImages(p: Product) {
  return Array.from(
    new Set(
      [p.heroImageUrl, ...activeVariants(p).flatMap((variant) => variant.imageUrls ?? [])].filter(
        Boolean,
      ),
    ),
  );
}

/** The category and its parents, top level first: Skincare › Moisturisers. */
export function categoryTrail(categories: Category[] | null, id?: string) {
  const byId = new Map((categories ?? []).map((category) => [category.id, category]));
  const trail: Category[] = [];
  for (
    let category = id ? byId.get(id) : undefined;
    category && !trail.includes(category);
    category = category.parentId ? byId.get(category.parentId) : undefined
  ) {
    trail.unshift(category);
  }
  return trail;
}

/** schema.org and Merchant Center names for option attributes; others are left out. */
const variantProperties: Record<string, "size" | "color" | "material" | "pattern"> = {
  size: "size",
  volume: "size",
  weight: "size",
  length: "size",
  pack: "size",
  count: "size",
  color: "color",
  colour: "color",
  shade: "color",
  material: "material",
  pattern: "pattern",
};

export function variantDetails(variant: Variant) {
  const details: Partial<Record<"size" | "color" | "material" | "pattern", string>> = {};
  for (const attribute of variant.attributes ?? []) {
    const property = variantProperties[attribute.name?.trim().toLowerCase() ?? ""];
    if (property && attribute.value && !details[property]) details[property] = attribute.value;
  }
  return details;
}

/** "KSh 450", or "From KSh 450" when options differ in price. */
export function priceSummary(p: Product) {
  const prices = activeVariants(p)
    .map((variant) => variant.price)
    .filter((price) => price > 0);
  if (!prices.length) return "";
  return `${new Set(prices).size > 1 ? "From " : ""}${money(Math.min(...prices))}`;
}

export const isInternalUrl = (href: string) =>
  (href.startsWith("/") && !href.startsWith("//")) || href.startsWith(`${siteUrl}/`);
