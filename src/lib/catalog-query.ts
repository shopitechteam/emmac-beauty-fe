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
};

export function productQuery(filters: CatalogFilters, page = 1) {
  const query = new URLSearchParams({ limit: "24", page: String(page) });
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
export function shopIntro(filters: CatalogFilters, categoryIntro?: string, brandName?: string) {
  if (filters.q) return defaultIntro;
  if (filters.category) return categoryIntro || defaultIntro;
  if (brandName)
    return `Every ${brandName} product we stock, with prices in KES and delivery across Kenya.`;
  return defaultIntro;
}
