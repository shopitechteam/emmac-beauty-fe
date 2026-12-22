import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { CatalogFilters } from "@/lib/catalog-query";
import { ShopListing, categoryExists, shopMetadata } from "../shop-listing";

/** A category landing page: /shop/skincare, /shop/face-oils (subcategories are flat too). */
type Props = {
  params: Promise<{ category: string }>;
  searchParams: Promise<CatalogFilters>;
};

async function filtersFor({ params, searchParams }: Props): Promise<CatalogFilters> {
  const [{ category }, query] = await Promise.all([params, searchParams]);
  // The path names the category (Next.js has already decoded it); a stray
  // ?category= in the query is ignored.
  return { ...query, category };
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const filters = await filtersFor(props);
  if (!(await categoryExists(filters.category ?? ""))) {
    return { title: "Category not found", robots: { index: false, follow: true } };
  }
  return shopMetadata(filters);
}

export default async function CategoryPage(props: Props) {
  const filters = await filtersFor(props);
  if (!(await categoryExists(filters.category ?? ""))) notFound();
  return <ShopListing filters={filters} />;
}
