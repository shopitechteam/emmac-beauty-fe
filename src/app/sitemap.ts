import type { MetadataRoute } from "next";
import { getPublic } from "@/lib/server-api";
import { absoluteUrl, categoryPath } from "@/lib/site";
import type { CatalogFacets, Category, Page, ProductCard } from "@/lib/types";

// Rebuilt at most once an hour; new products appear without a deploy.
export const revalidate = 3600;

type ListedProduct = ProductCard & { updatedAt?: string; publishedAt?: string };

const MAX_PAGES = 50; // 5,000 products; split into several sitemaps before outgrowing this.

/**
 * Every indexable URL: the static pages, each category and brand landing page
 * that has products, and every product. lastModified is only set when the API
 * gives a real date; a "now" on every entry teaches Google to ignore it.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [first, facets, categories] = await Promise.all([
    getPublic<Page<ListedProduct>>("products?limit=100&page=1"),
    getPublic<CatalogFacets>("products/facets"),
    getPublic<Category[]>("categories"),
  ]);
  const more = first
    ? await Promise.all(
        Array.from({ length: Math.min(first.meta.pages, MAX_PAGES) - 1 }, (_, index) =>
          getPublic<Page<ListedProduct>>(`products?limit=100&page=${index + 2}`),
        ),
      )
    : [];
  const products = [first, ...more].flatMap((page) => page?.items ?? []);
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
    const lastModified = product.updatedAt || product.publishedAt;
    return {
      url: absoluteUrl(`/products/${product.slug}`),
      ...(lastModified ? { lastModified } : {}),
      changeFrequency: "weekly" as const,
      priority: 0.7,
      ...(product.imageUrl ? { images: [product.imageUrl] } : {}),
    };
  });

  return [...pages, ...categoryPages, ...brandPages, ...productPages];
}
