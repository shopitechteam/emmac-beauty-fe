import type { Metadata } from "next";
import { getPublic } from "@/lib/server-api";
import { ShopGrid } from "@/components/shop-grid";
import { JsonLd } from "@/components/json-ld";
import { productQuery, type CatalogFilters } from "@/lib/catalog-query";
import { siteUrl } from "@/lib/site";
import type { CatalogFacets, Category, Page, ProductCard } from "@/lib/types";
export const metadata: Metadata = {
  title: "Shop skincare, makeup & beauty",
  description:
    "Explore beauty essentials, skincare and makeup at Emmac. Shop in KES with delivery across Kenya.",
  alternates: { canonical: "/shop" },
};
export default async function Shop({ searchParams }: { searchParams: Promise<CatalogFilters> }) {
  const params = await searchParams;
  const [products, facets] = await Promise.all([
    getPublic<Page<ProductCard>>(`products?${productQuery(params)}`, true),
    getPublic<CatalogFacets>("products/facets", true),
  ]);
  let resolvedFacets = facets;
  if (!resolvedFacets) {
    const [categories, fallbackProducts] = await Promise.all([
      getPublic<Category[]>("categories", true),
      getPublic<Page<ProductCard>>("products?limit=100", true),
    ]);
    resolvedFacets = deriveFacets(fallbackProducts?.items || [], categories || []);
  }
  return (
    <>
      <ShopGrid
        key={productQuery(params)}
        initial={products}
        facets={resolvedFacets}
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

function deriveFacets(products: ProductCard[], categories: Category[]): CatalogFacets {
  const byId = new Map(categories.map((category) => [category.id, category]));
  const counts = new Map<string, number>();
  const brands = new Map<string, { name: string; slug: string; count: number }>();
  for (const product of products) {
    const brandSlug = product.brand
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
    if (brandSlug) {
      const brand = brands.get(brandSlug) || { name: product.brand, slug: brandSlug, count: 0 };
      brand.count++;
      brands.set(brandSlug, brand);
    }
    let categoryId = product.categoryId;
    const seen = new Set<string>();
    while (categoryId && !seen.has(categoryId)) {
      seen.add(categoryId);
      counts.set(categoryId, (counts.get(categoryId) || 0) + 1);
      categoryId = byId.get(categoryId)?.parentId || undefined;
    }
  }
  const prices = products.map((product) => product.minPrice);
  return {
    total: products.length,
    categories: categories
      .filter((category) => counts.has(category.id))
      .map((category) => ({
        id: category.id,
        name: category.name,
        slug: category.slug,
        parentId: category.parentId || undefined,
        level: category.level || 1,
        count: counts.get(category.id) || 0,
      })),
    brands: [...brands.values()].sort((a, b) => a.name.localeCompare(b.name)),
    price: {
      min: prices.length ? Math.min(...prices) : 0,
      max: prices.length ? Math.max(...prices) : 0,
    },
    counts: {
      inStock: products.filter((product) => product.inStock).length,
      onSale: products.filter((product) => product.isOnSale).length,
      reviewed: products.filter((product) => (product.reviewCount || 0) > 0).length,
    },
  };
}
