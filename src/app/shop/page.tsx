import type { Metadata } from "next";
import { getPublic } from "@/lib/server-api";
import { ShopGrid } from "@/components/shop-grid";
import { JsonLd } from "@/components/json-ld";
import { siteUrl } from "@/lib/site";
import type { Category, Page, ProductCard } from "@/lib/types";
export const metadata: Metadata = {
  title: "Shop skincare, makeup & beauty",
  description:
    "Explore beauty essentials, skincare and makeup at Emmac. Shop in KES with delivery across Kenya.",
  alternates: { canonical: "/shop" },
};
export default async function Shop({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; category?: string; sort?: string }>;
}) {
  const params = await searchParams;
  const query = new URLSearchParams({ limit: "24" });
  if (params.q) query.set("q", params.q);
  if (params.category) query.set("categorySlug", params.category);
  if (params.sort) query.set("sort", params.sort);
  const [products, categories] = await Promise.all([
    getPublic<Page<ProductCard>>(`products?${query}`),
    getPublic<Category[]>("categories"),
  ]);
  return (
    <>
      <div className="page-intro shop-intro">
        <div className="container">
          <span className="eyebrow">The Emmac edit</span>
          <h1>
            Find your next <em>favourite.</em>
          </h1>
          <p>Good beauty starts with the things that feel right for you.</p>
        </div>
      </div>
      <ShopGrid initial={products} categories={categories || []} filters={params} />
      {products?.items?.length ? (
        <JsonLd
          data={{
            "@context": "https://schema.org",
            "@type": "ItemList",
            name: "Emmac beauty collection",
            itemListElement: products.items.map((p, i) => ({
              "@type": "ListItem",
              position: i + 1,
              name: p.name,
              url: `${siteUrl}/products/${p.slug}`,
            })),
          }}
        />
      ) : null}
    </>
  );
}
