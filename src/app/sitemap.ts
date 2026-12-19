import type { MetadataRoute } from "next";
import { getPublic } from "@/lib/server-api";
import { siteUrl } from "@/lib/site";
import type { Page, ProductCard } from "@/lib/types";
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const basic: MetadataRoute.Sitemap = ["", "/shop", "/about", "/routine", "/faq"].map((path) => ({
    url: `${siteUrl}${path}`,
    lastModified: new Date(),
    changeFrequency: path === "/shop" ? "daily" : "monthly",
    priority: path === "" ? 1 : 0.7,
  }));
  const first = await getPublic<Page<ProductCard>>("products?limit=100&page=1");
  const pages = first ? [first] : [];
  for (let page = 2; first && page <= Math.min(first.meta.pages, 50); page++) {
    const result = await getPublic<Page<ProductCard>>(`products?limit=100&page=${page}`);
    if (!result) break;
    pages.push(result);
  }
  return [
    ...basic,
    ...pages
      .flatMap((result) => result.items)
      .map((p) => ({
        url: `${siteUrl}/products/${p.slug}`,
        lastModified: new Date(),
        changeFrequency: "weekly" as const,
        priority: 0.6,
      })),
  ];
}
