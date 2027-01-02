import { categoryPath } from "./site";

export type CatalogFilters = {
  q?: string;
  category?: string;
  brand?: string;
  sort?: string;
  min?: string;
  max?: string;
  stock?: string;
  sale?: string;
  rating?: string;
  page?: string;
};

export const PAGE_SIZE = 24;

/** The filters a shop URL may carry. Anything else (utm_…, gclid…) never reaches a link. */
const linkFilters = ["q", "brand", "sort", "min", "max", "stock", "sale", "rating"] as const;

/** ?page=3 → 3. Missing or malformed values are page 1. */
export function pageNumber(value?: string) {
  return value && /^[1-9]\d{0,5}$/.test(value) ? Number(value) : 1;
}

/** /shop/skincare?sort=… for a category, /shop?… otherwise. Page 1 has no page parameter. */
export function shopHref(filters: CatalogFilters, page = 1) {
  const query = new URLSearchParams();
  for (const key of linkFilters) if (filters[key]) query.set(key, filters[key]);
  if (page > 1) query.set("page", String(page));
  const base = filters.category ? categoryPath(filters.category) : "/shop";
  return `${base}${query.size ? `?${query}` : ""}`;
}

export function productQuery(filters: CatalogFilters, page = pageNumber(filters.page)) {
  const query = new URLSearchParams({ limit: String(PAGE_SIZE), page: String(page) });
  if (filters.q) query.set("q", filters.q);
  if (filters.category) query.set("categorySlug", filters.category);
  if (filters.brand) query.set("brand", filters.brand);
  if (filters.sort) query.set("sort", filters.sort);
  if (filters.min && /^\d+$/.test(filters.min)) query.set("minPrice", filters.min);
  if (filters.max && /^\d+$/.test(filters.max)) query.set("maxPrice", filters.max);
  if (filters.stock === "1") query.set("inStock", "true");
  if (filters.sale === "1") query.set("onSale", "true");
  if (filters.rating && /^(4|4\.5)$/.test(filters.rating)) query.set("minRating", filters.rating);
  return query.toString();
}

const defaultIntro = "Skincare, makeup and everyday beauty, thoughtfully gathered for you.";

/** The line under the shop heading. */
export function shopIntro(
  filters: CatalogFilters,
  categoryIntro?: string,
  brandName?: string,
  category?: { name: string; count: number; parentName?: string },
) {
  if (filters.q) return defaultIntro;
  if (filters.category) {
    if (categoryIntro) return categoryIntro;
    // No description written yet: say what is true of this shelf, not of the whole shop.
    return category
      ? `${category.count} ${category.count === 1 ? "product" : "products"} in ${category.name}${category.parentName ? `, part of our ${category.parentName} range` : ""}. Prices in KES, with delivery across Kenya.`
      : defaultIntro;
  }
  if (brandName)
    return `Every ${brandName} product we stock, with prices in KES and delivery across Kenya.`;
  return defaultIntro;
}
