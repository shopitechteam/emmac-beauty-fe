import type { Metadata } from "next";
import type { CatalogFilters } from "@/lib/catalog-query";
import { ShopListing, shopMetadata } from "./shop-listing";

// Old /shop?category=… links are redirected to /shop/<category> by src/proxy.ts.
type Props = { searchParams: Promise<CatalogFilters> };

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  return shopMetadata(await searchParams);
}

export default async function Shop({ searchParams }: Props) {
  return <ShopListing filters={await searchParams} />;
}
