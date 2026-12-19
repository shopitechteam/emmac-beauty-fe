"use client";
import { useInfiniteQuery } from "@tanstack/react-query";
import { ArrowLeft, Search, SlidersHorizontal, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { apiRequest } from "@/lib/client-api";
import { productQuery, type CatalogFilters } from "@/lib/catalog-query";
import type { Brand, Category, Page, ProductCard as Product } from "@/lib/types";
import { ProductCard } from "./product-card";

export function ShopGrid({
  initial,
  categories,
  brands,
  filters,
}: {
  initial: Page<Product> | null;
  categories: Category[];
  brands: Brand[];
  filters: CatalogFilters;
}) {
  const router = useRouter();
  const [query, setQuery] = useState(filters.q || "");
  const [min, setMin] = useState(filters.min || "");
  const [max, setMax] = useState(filters.max || "");
  const [filterOpen, setFilterOpen] = useState(false);
  const key = [
    "products",
    filters.q || "",
    filters.category || "",
    filters.brand || "",
    filters.sort || "",
    filters.min || "",
    filters.max || "",
    filters.stock || "",
    filters.sale || "",
  ];
  const { data, isPending, isError, hasNextPage, fetchNextPage, isFetchingNextPage } =
    useInfiniteQuery({
      queryKey: key,
      initialPageParam: 1,
      queryFn: ({ pageParam }) =>
        apiRequest<Page<Product>>(`products?${productQuery(filters, pageParam)}`),
      getNextPageParam: (last) => (last.meta.hasNextPage ? last.meta.page + 1 : undefined),
      initialData: initial ? { pages: [initial], pageParams: [1] } : undefined,
      retry: 1,
    });
  const items = data?.pages.flatMap((page) => page.items) || [];
  const navigate = (patch: Partial<CatalogFilters>) => {
    const next = { ...filters, ...patch };
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(next)) if (value) params.set(key, value);
    setFilterOpen(false);
    router.push(`/shop${params.size ? `?${params}` : ""}`);
  };
  const active = [
    filters.category,
    filters.brand,
    filters.min,
    filters.max,
    filters.stock,
    filters.sale,
  ].filter(Boolean).length;
  const heading =
    categories.find((category) => category.slug === filters.category)?.name ||
    (filters.q ? `Results for “${filters.q}”` : "Shop all beauty");
  return (
    <div className="container flow-page browse-page">
      <Link href="/" className="flow-back">
        <ArrowLeft size={17} /> Back to home
      </Link>
      <div className="flow-page-heading">
        <div>
          <span className="eyebrow">The Emmac edit</span>
          <h1>{heading}</h1>
          <p>Discover the beauty finds that feel like you.</p>
        </div>
      </div>
      <div className="browse-layout">
        <aside className={`browse-filters ${filterOpen ? "is-open" : ""}`}>
          <div className="browse-filter-heading">
            <h2>Filters</h2>
            <button type="button" onClick={() => setFilterOpen(false)} aria-label="Close filters">
              <X size={19} />
            </button>
          </div>
          <fieldset>
            <legend>Category</legend>
            <button
              type="button"
              className={!filters.category ? "selected" : ""}
              onClick={() => navigate({ category: "" })}
            >
              All beauty
            </button>
            {categories.map((category) => (
              <button
                type="button"
                key={category.id}
                className={filters.category === category.slug ? "selected" : ""}
                onClick={() => navigate({ category: category.slug })}
              >
                {category.name}
              </button>
            ))}
          </fieldset>
          <div className="browse-filter-group">
            <label htmlFor="browse-brand">Brand</label>
            <select
              id="browse-brand"
              value={filters.brand || ""}
              onChange={(event) => navigate({ brand: event.target.value })}
            >
              <option value="">All brands</option>
              {brands.map((brand) => (
                <option key={brand.id} value={brand.slug}>
                  {brand.name}
                </option>
              ))}
            </select>
          </div>
          <form
            className="browse-filter-group"
            onSubmit={(event) => {
              event.preventDefault();
              navigate({ min, max });
            }}
          >
            <label>Price in KES</label>
            <div className="browse-price-inputs">
              <input
                type="number"
                min="0"
                inputMode="numeric"
                placeholder="Min"
                aria-label="Minimum price"
                value={min}
                onChange={(event) => setMin(event.target.value)}
              />
              <input
                type="number"
                min="0"
                inputMode="numeric"
                placeholder="Max"
                aria-label="Maximum price"
                value={max}
                onChange={(event) => setMax(event.target.value)}
              />
            </div>
            <button type="submit" className="browse-price-apply">
              Apply price
            </button>
          </form>
          <div className="browse-filter-group browse-checks">
            <label>
              <input
                type="checkbox"
                checked={filters.stock === "1"}
                onChange={(event) => navigate({ stock: event.target.checked ? "1" : "" })}
              />{" "}
              In stock
            </label>
            <label>
              <input
                type="checkbox"
                checked={filters.sale === "1"}
                onChange={(event) => navigate({ sale: event.target.checked ? "1" : "" })}
              />{" "}
              On sale
            </label>
          </div>
          {active > 0 && (
            <button
              type="button"
              className="browse-clear"
              onClick={() => {
                setMin("");
                setMax("");
                navigate({ category: "", brand: "", min: "", max: "", stock: "", sale: "" });
              }}
            >
              Clear filters
            </button>
          )}
        </aside>
        <div className="browse-results">
          <div className="browse-toolbar">
            <form
              onSubmit={(event) => {
                event.preventDefault();
                navigate({ q: query });
              }}
              className="shop-search"
            >
              <Search size={18} />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search the collection"
                aria-label="Search the collection"
              />
            </form>
            <button
              type="button"
              className="browse-filter-toggle"
              onClick={() => setFilterOpen(true)}
            >
              <SlidersHorizontal size={18} /> Filters {active > 0 ? `(${active})` : ""}
            </button>
            <select
              aria-label="Sort products"
              value={filters.sort || ""}
              onChange={(event) => navigate({ sort: event.target.value })}
            >
              <option value="">Newest first</option>
              <option value="featured">Featured</option>
              <option value="bestselling">Bestselling</option>
              <option value="rating">Top rated</option>
              <option value="price_asc">Price: low to high</option>
              <option value="price_desc">Price: high to low</option>
            </select>
          </div>
          <p className="browse-result-count">{data?.pages[0]?.meta.total ?? 0} products</p>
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
                  type="button"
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
                type="button"
                className="button button-outline"
                onClick={() =>
                  navigate({
                    q: "",
                    category: "",
                    brand: "",
                    min: "",
                    max: "",
                    stock: "",
                    sale: "",
                  })
                }
              >
                View all beauty
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
