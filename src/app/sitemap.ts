import type { MetadataRoute } from "next";
import { connection } from "next/server";
import { getAllProducts } from "@/lib/catalog";
import { getPublicResource } from "@/lib/server-api";
import { absoluteUrl, categoryPath } from "@/lib/site";
import type { CatalogFacets, Category } from "@/lib/types";

// Google accepts 50,000 URLs in one sitemap. Split this one before the shop gets there.
const MAX_URLS = 50_000;

/**
 * Every indexable URL: the static pages, each category and brand landing page
 * that has products, and every product. lastModified is only set when the API
 * gives the date of the last change; a "now" on every entry teaches Google to
 * ignore it.
 *
 * Built per request from API answers cached for a minute. If the catalogue
 * cannot be read it fails (500) and search engines keep the last copy they
 * have, where a sitemap without products would tell them the shop is empty.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  await connection();
  const [products, facets, categories] = await Promise.all([
    getAllProducts(),
    getPublicResource<CatalogFacets>("products/facets"),
    getPublicResource<Category[]>("categories"),
  ]);
  const categoryDetails = new Map((categories ?? []).map((category) => [category.slug, category]));

  const pages: MetadataRoute.Sitemap = [
    { url: absoluteUrl("/"), changeFrequency: "daily", priority: 1 },
    { url: absoluteUrl("/shop"), changeFrequency: "daily", priority: 0.9 },
    { url: absoluteUrl("/about"), changeFrequency: "monthly", priority: 0.5 },
    { url: absoluteUrl("/faq"), changeFrequency: "monthly", priority: 0.5 },
    { url: absoluteUrl("/routine"), changeFrequency: "monthly", priority: 0.4 },
  ];

  const categoryPages: MetadataRoute.Sitemap = (facets?.categories ?? [])
    .filter((category) => category.count > 0)
    .map((category) => {
      const details = categoryDetails.get(category.slug);
      return {
        url: absoluteUrl(categoryPath(category.slug)),
        ...(details?.updatedAt ? { lastModified: details.updatedAt } : {}),
        changeFrequency: "weekly" as const,
        priority: category.level === 1 ? 0.8 : 0.7,
        ...(details?.imageUrl ? { images: [details.imageUrl] } : {}),
      };
    });

  const brandPages: MetadataRoute.Sitemap = (facets?.brands ?? [])
    .filter((brand) => brand.count > 0)
    .map((brand) => ({
      url: absoluteUrl(`/shop?brand=${encodeURIComponent(brand.slug)}`),
      changeFrequency: "weekly" as const,
      priority: 0.6,
    }));

  const productPages: MetadataRoute.Sitemap = products.map((product) => {
    return {
      url: absoluteUrl(`/products/${product.slug}`),
      ...(product.updatedAt ? { lastModified: product.updatedAt } : {}),
      changeFrequency: "weekly" as const,
      priority: 0.7,
      ...(product.imageUrl ? { images: [product.imageUrl] } : {}),
    };
  });

  const all = [...pages, ...categoryPages, ...brandPages, ...productPages];
  if (all.length > MAX_URLS) console.error(`Sitemap has ${all.length} URLs: split it.`);
  return all.slice(0, MAX_URLS);
}
