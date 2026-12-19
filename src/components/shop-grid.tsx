"use client";
import { useInfiniteQuery } from "@tanstack/react-query";
import { Search, SlidersHorizontal } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { apiRequest } from "@/lib/client-api";
import type { Category, Page, ProductCard as Product } from "@/lib/types";
import { ProductCard } from "./product-card";
export function ShopGrid({
  initial,
  categories,
  filters,
}: {
  initial: Page<Product> | null;
  categories: Category[];
  filters: { q?: string; category?: string; sort?: string };
}) {
  const router = useRouter();
  const [query, setQuery] = useState(filters.q || "");
  const [filterOpen, setFilterOpen] = useState(false);
  const key = ["products", filters.q || "", filters.category || "", filters.sort || ""];
  const { data, isPending, isError, hasNextPage, fetchNextPage, isFetchingNextPage } =
    useInfiniteQuery({
      queryKey: key,
      initialPageParam: 1,
      queryFn: ({ pageParam }) => {
        const q = new URLSearchParams({ limit: "24", page: String(pageParam) });
        if (filters.q) q.set("q", filters.q);
        if (filters.category) q.set("categorySlug", filters.category);
        if (filters.sort) q.set("sort", filters.sort);
        return apiRequest<Page<Product>>(`products?${q}`);
      },
      getNextPageParam: (last) => (last.meta.hasNextPage ? last.meta.page + 1 : undefined),
      initialData: initial ? { pages: [initial], pageParams: [1] } : undefined,
      retry: 1,
    });
  const items = data?.pages.flatMap((page) => page.items) || [];
  const navigate = (patch: Partial<typeof filters>) => {
    const next = { ...filters, ...patch };
    const q = new URLSearchParams();
    if (next.q) q.set("q", next.q);
    if (next.category) q.set("category", next.category);
    if (next.sort) q.set("sort", next.sort);
    router.push(`/shop${q.size ? `?${q}` : ""}`);
  };
  return (
    <section className="section container shop-layout">
      <aside className={`shop-sidebar ${filterOpen ? "show" : ""}`}>
        <div className="sidebar-heading">
          Browse by{" "}
          <button className="mobile-only text-button" onClick={() => setFilterOpen(false)}>
            Done
          </button>
        </div>
        <button
          className={!filters.category ? "filter-choice selected" : "filter-choice"}
          onClick={() => navigate({ category: "" })}
        >
          All beauty
        </button>
        {categories.map((category) => (
          <button
            key={category.id}
            className={
              filters.category === category.slug ? "filter-choice selected" : "filter-choice"
            }
            onClick={() => navigate({ category: category.slug })}
          >
            {category.name}
          </button>
        ))}
      </aside>
      <div className="shop-main">
        <div className="shop-toolbar">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              navigate({ q: query });
            }}
            className="shop-search"
          >
            <Search size={18} />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search the collection"
              aria-label="Search the collection"
            />
          </form>
          <button className="filter-toggle mobile-only" onClick={() => setFilterOpen(!filterOpen)}>
            <SlidersHorizontal size={18} /> Filters
          </button>
          <select
            aria-label="Sort products"
            value={filters.sort || ""}
            onChange={(e) => navigate({ sort: e.target.value })}
          >
            <option value="">Newest first</option>
            <option value="featured">Featured</option>
            <option value="price_asc">Price: low to high</option>
            <option value="price_desc">Price: high to low</option>
          </select>
        </div>
        <p className="result-count">{data?.pages[0]?.meta.total ?? 0} beautiful finds</p>
        {isPending ? (
          <div className="product-grid">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="product-skeleton" />
            ))}
          </div>
        ) : items.length ? (
          <>
            <div className="product-grid">
              {items.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
            {hasNextPage && (
              <button
                className="button button-outline load-more"
                disabled={isFetchingNextPage}
                onClick={() => fetchNextPage()}
              >
                {isFetchingNextPage ? "Loading..." : "Load more beauty"}
              </button>
            )}
          </>
        ) : (
          <div className="empty-state">
            <h2>{isError ? "The collection is taking a moment." : "No matches just yet."}</h2>
            <p>
              {isError
                ? "Please refresh and try again."
                : "Try another search or browse all beauty."}
            </p>
            <button
              className="button button-outline"
              onClick={() => navigate({ q: "", category: "" })}
            >
              View all beauty
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
