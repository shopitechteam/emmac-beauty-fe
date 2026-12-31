import type { Metadata } from "next";
import { Suspense } from "react";
import { ShopResultsSkeleton } from "@/components/shop-results";
import { productQuery, type CatalogFilters } from "@/lib/catalog-query";
import { ShopListing, shopMetadata } from "./shop-listing";

// Old /shop?category=… links are redirected to /shop/<category> by src/proxy.ts.
type Props = { searchParams: Promise<CatalogFilters> };

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  return shopMetadata(await searchParams);
}

export default async function Shop({ searchParams }: Props) {
  const filters = await searchParams;
  return (
    <Suspense key={productQuery(filters)} fallback={<ShopResultsSkeleton />}>
      <ShopListing filters={filters} />
    </Suspense>
  );
}
