import type { Metadata } from "next";
import { getPublic } from "@/lib/server-api";
import { ShopGrid } from "@/components/shop-grid";
import { JsonLd } from "@/components/json-ld";
import { productQuery, type CatalogFilters } from "@/lib/catalog-query";
import { siteUrl } from "@/lib/site";
import type { Brand, Category, Page, ProductCard } from "@/lib/types";
export const metadata: Metadata = {
  title: "Shop skincare, makeup & beauty",
  description:
    "Explore beauty essentials, skincare and makeup at Emmac. Shop in KES with delivery across Kenya.",
  alternates: { canonical: "/shop" },
};
export default async function Shop({ searchParams }: { searchParams: Promise<CatalogFilters> }) {
  const params = await searchParams;
  const [products, categories, brands] = await Promise.all([
    getPublic<Page<ProductCard>>(`products?${productQuery(params)}`),
    getPublic<Category[]>("categories?level=1"),
    getPublic<Brand[]>("brands"),
  ]);
  return (
    <>
      <ShopGrid
        initial={products}
        categories={categories || []}
        brands={brands || []}
        filters={params}
      />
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
