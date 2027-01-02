import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ShopResultsSkeleton } from "@/components/shop-results";
import { productQuery, type CatalogFilters } from "@/lib/catalog-query";
import { ShopListing, listingExists, shopMetadata } from "./shop-listing";

// Old /shop?category=… links are redirected to /shop/<category> by src/proxy.ts.
type Props = { searchParams: Promise<CatalogFilters> };

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const filters = await searchParams;
  if (!(await listingExists(filters))) {
    return { title: "Page not found", robots: { index: false, follow: true } };
  }
  return shopMetadata(filters);
}

export default async function Shop({ searchParams }: Props) {
  const filters = await searchParams;
  if (!(await listingExists(filters))) notFound();
  return (
    <Suspense key={productQuery(filters)} fallback={<ShopResultsSkeleton />}>
      <ShopListing filters={filters} />
    </Suspense>
  );
}
