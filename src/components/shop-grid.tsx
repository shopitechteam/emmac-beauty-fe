"use client";

import { useInfiniteQuery } from "@tanstack/react-query";
import {
  ArrowLeft,
  ChevronDown,
  ChevronRight,
  Search,
  SlidersHorizontal,
  Star,
  X,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { apiRequest } from "@/lib/client-api";
import { productQuery, type CatalogFilters } from "@/lib/catalog-query";
import { categoryPath, money } from "@/lib/site";
import { BackToTop } from "@/components/back-to-top";
import { ProductCard } from "@/components/product-card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { CatalogFacets, Page, ProductCard as Product } from "@/lib/types";

const defaultIntro = "Skincare, makeup and everyday beauty, thoughtfully gathered for you.";

const EMPTY = { q: "", category: "", brand: "", min: "", max: "", stock: "", sale: "", rating: "" };

type FacetCategory = CatalogFacets["categories"][number];

const SORT_OPTIONS = [
  { value: "newest", label: "Newest" },
  { value: "featured", label: "Featured" },
  { value: "bestselling", label: "Bestselling" },
  { value: "rating", label: "Top rated" },
  { value: "price_asc", label: "Price: low to high" },
  { value: "price_desc", label: "Price: high to low" },
];

export function ShopGrid({
  initial,
  facets,
  filters,
  intro,
}: {
  initial: Page<Product> | null;
  facets: CatalogFacets;
  filters: CatalogFilters;
  /** The line under the heading: the category's own description when it has one. */
  intro?: string;
}) {
  const router = useRouter();
  const [query, setQuery] = useState(filters.q || "");
  const searchTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const previousSearch = useRef(filters.q || "");
  const [min, setMin] = useState(filters.min || "");
  const [max, setMax] = useState(filters.max || "");
  const [filterOpen, setFilterOpen] = useState(false);
  const [draft, setDraft] = useState<CatalogFilters>(filters);
  useEffect(() => {
    const nextSearch = filters.q || "";
    setQuery((current) => (current === previousSearch.current ? nextSearch : current));
    previousSearch.current = nextSearch;
  }, [filters.q]);
  useEffect(
    () => () => {
      if (searchTimer.current) clearTimeout(searchTimer.current);
    },
    [],
  );
  const key = ["products", productQuery(filters)];
  const {
    data,
    isPending,
    isError,
    hasNextPage,
    fetchNextPage,
    isFetching,
    isFetchingNextPage,
    isFetchNextPageError,
  } = useInfiniteQuery({
    queryKey: key,
    initialPageParam: 1,
    queryFn: ({ pageParam }) =>
      apiRequest<Page<Product>>(`products?${productQuery(filters, pageParam)}`),
    getNextPageParam: (last) => (last.meta.hasNextPage ? last.meta.page + 1 : undefined),
    initialData: initial ? { pages: [initial], pageParams: [1] } : undefined,
    retry: 1,
  });
  const layout = useRef<HTMLDivElement>(null);
  const loadMore = useRef<HTMLButtonElement>(null);
  // Infinite scroll: fetch the next page shortly before its button comes into
  // view. After a failure it stops, and the button becomes a manual retry.
  const autoLoad = hasNextPage && !isFetching && !isFetchNextPageError;
  useEffect(() => {
    const target = loadMore.current;
    if (!autoLoad || !target) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) void fetchNextPage();
      },
      { rootMargin: "0px 0px 600px 0px" },
    );
    observer.observe(target);
    return () => observer.disconnect();
  }, [autoLoad, fetchNextPage]);
  const items = data?.pages.flatMap((page) => page.items) || [];
  const total = data?.pages[0]?.meta.total ?? 0;
  const selected = filterOpen ? draft : filters;
  const category = facets.categories.find((item) => item.slug === selected.category);
  const appliedCategory = facets.categories.find((item) => item.slug === filters.category);
  const brandName = facets.brands.find((brand) => brand.slug === filters.brand)?.name;
  const rootCategories = facets.categories.filter((item) => item.level === 1);
  const categoryById = new Map(facets.categories.map((item) => [item.id, item]));
  const activeCategoryIds = new Set<string>();
  for (
    let item = category;
    item;
    item = item.parentId ? categoryById.get(item.parentId) : undefined
  ) {
    activeCategoryIds.add(item.id);
  }
  const chips: Array<{ key: keyof CatalogFilters; label: string }> = [
    ...(filters.q ? [{ key: "q" as const, label: `Search: ${filters.q}` }] : []),
    ...(filters.category
      ? [{ key: "category" as const, label: appliedCategory?.name || filters.category }]
      : []),
    ...(filters.brand
      ? [
          {
            key: "brand" as const,
            label:
              facets.brands.find((brand) => brand.slug === filters.brand)?.name || filters.brand,
          },
        ]
      : []),
    ...(filters.min ? [{ key: "min" as const, label: `From ${money(Number(filters.min))}` }] : []),
    ...(filters.max ? [{ key: "max" as const, label: `Up to ${money(Number(filters.max))}` }] : []),
    ...(filters.rating ? [{ key: "rating" as const, label: `${filters.rating}★ & up` }] : []),
    ...(filters.stock ? [{ key: "stock" as const, label: "In stock" }] : []),
    ...(filters.sale ? [{ key: "sale" as const, label: "On sale" }] : []),
  ];

  /** /shop/skincare?sort=… for a category, /shop?… otherwise. */
  function hrefFor(next: CatalogFilters) {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(next))
      if (value && key !== "category") params.set(key, value);
    const base = next.category ? categoryPath(next.category) : "/shop";
    return `${base}${params.size ? `?${params}` : ""}`;
  }
  function cancelSearchTimer() {
    if (searchTimer.current) clearTimeout(searchTimer.current);
    searchTimer.current = null;
  }
  function go(next: CatalogFilters, replace = false) {
    cancelSearchTimer();
    setFilterOpen(false);
    const href = hrefFor(next);
    // Filters stay on screen while scrolling, so return to the start of the
    // results rather than the top of the page, and only when they are above.
    if (layout.current && layout.current.getBoundingClientRect().top < 0)
      layout.current.scrollIntoView({ behavior: "instant", block: "start" });
    if (replace) router.replace(href, { scroll: false });
    else router.push(href, { scroll: false });
  }
  function updateSearch(value: string) {
    setQuery(value);
    if (searchTimer.current) clearTimeout(searchTimer.current);
    searchTimer.current = setTimeout(() => {
      searchTimer.current = null;
      const nextSearch = value.trim();
      if (nextSearch !== (filters.q || "")) go({ ...filters, q: nextSearch }, true);
    }, 400);
  }
  function change(patch: Partial<CatalogFilters>) {
    if (filterOpen) setDraft((current) => ({ ...current, ...patch }));
    else go({ ...filters, ...patch });
  }
  function openFilters() {
    setDraft(filters);
    setMin(filters.min || "");
    setMax(filters.max || "");
    setFilterOpen(true);
  }
  function categoryOption(item: FacetCategory, depth = 0) {
    return (
      <button
        key={item.id}
        type="button"
        className={`shop-facet-option ${selected.category === item.slug ? "selected" : ""}`}
        style={{ paddingLeft: `${12 + depth * 16}px` }}
        onClick={() => change({ category: selected.category === item.slug ? "" : item.slug })}
        aria-pressed={selected.category === item.slug}
      >
        <span>{item.name}</span>
        <span className="shop-facet-count">{item.count}</span>
      </button>
    );
  }
  function childrenOf(parentId: string) {
    return facets.categories.filter((item) => item.parentId === parentId);
  }

  return (
    <div className="container flow-page browse-page shop-rework">
      <Link href="/" className="flow-back">
        <ArrowLeft size={16} /> Home
      </Link>
      <header className="shop-hero">
        <div>
          <span className="eyebrow">EMMAC BEAUTY / THE COLLECTION</span>
          <h1>
            {category?.name ||
              (filters.q
                ? `Results for “${filters.q}”`
                : brandName || "Shop skincare, makeup and beauty")}
          </h1>
          <p>{intro || defaultIntro}</p>
        </div>
        <div className="shop-hero-note">
          <span>Made for your routine</span>
          <strong>Beauty that feels like you.</strong>
          <small>Shop in KES · Delivery across Kenya</small>
        </div>
      </header>
      {rootCategories.length > 0 && (
        <nav className="shop-category-rail" aria-label="Shop by category">
          {/* Real links, so search engines can follow them to each category page. */}
          <Link
            href={hrefFor({ ...filters, category: "" })}
            className={!filters.category ? "selected" : ""}
            aria-current={!filters.category ? "page" : undefined}
            onClick={cancelSearchTimer}
          >
            All beauty
          </Link>
          {rootCategories.map((item) => (
            <Link
              key={item.id}
              href={hrefFor({ ...filters, category: item.slug })}
              className={activeCategoryIds.has(item.id) ? "selected" : ""}
              aria-current={filters.category === item.slug ? "page" : undefined}
              onClick={cancelSearchTimer}
            >
              {item.name}
              <span>{item.count}</span>
            </Link>
          ))}
        </nav>
      )}
      <div className="browse-layout" ref={layout}>
        {filterOpen && (
          <button
            type="button"
            className="shop-filter-scrim"
            aria-label="Close filters"
            onClick={() => setFilterOpen(false)}
          />
        )}
        <aside
          className={`browse-filters ${filterOpen ? "is-open" : ""}`}
          aria-label="Product filters"
        >
          <div className="browse-filter-heading">
            <div>
              <span className="eyebrow">REFINE YOUR EDIT</span>
              <h2>Filters</h2>
            </div>
            <button type="button" onClick={() => setFilterOpen(false)} aria-label="Close filters">
              <X size={20} />
            </button>
          </div>
          <div className="shop-filter-body">
            <fieldset className="shop-facet-group">
              <legend>Category</legend>
              <button
                type="button"
                className={`shop-facet-option ${!selected.category ? "selected" : ""}`}
                onClick={() => change({ category: "" })}
              >
                <span>All beauty</span>
                <span className="shop-facet-count">{facets.total}</span>
              </button>
              {rootCategories.map((item) => (
                <div key={item.id}>
                  {categoryOption(item)}
                  {activeCategoryIds.has(item.id) &&
                    childrenOf(item.id).map((child) => (
                      <div key={child.id}>
                        {categoryOption(child, 1)}
                        {activeCategoryIds.has(child.id) &&
                          childrenOf(child.id).map((leaf) => categoryOption(leaf, 2))}
                      </div>
                    ))}
                </div>
              ))}
            </fieldset>
            {facets.brands.length > 0 && (
              <fieldset className="shop-facet-group">
                <legend>Brand</legend>
                <button
                  type="button"
                  className={`shop-facet-option ${!selected.brand ? "selected" : ""}`}
                  onClick={() => change({ brand: "" })}
                >
                  <span>All brands</span>
                </button>
                {facets.brands.map((brand) => (
                  <button
                    key={brand.slug}
                    type="button"
                    className={`shop-facet-option ${selected.brand === brand.slug ? "selected" : ""}`}
                    onClick={() =>
                      change({ brand: selected.brand === brand.slug ? "" : brand.slug })
                    }
                  >
                    <span>{brand.name}</span>
                    <span className="shop-facet-count">{brand.count}</span>
                  </button>
                ))}
              </fieldset>
            )}
            <form
              className="shop-facet-group"
              onSubmit={(event) => {
                event.preventDefault();
                if (min && max && Number(min) > Number(max)) return;
                change({ min, max });
              }}
            >
              <label className="shop-facet-title">Price · KES</label>
              <p className="shop-facet-hint">
                From {money(facets.price.min)} to {money(facets.price.max)}
              </p>
              <div className="browse-price-inputs">
                <input
                  type="number"
                  min="0"
                  inputMode="numeric"
                  placeholder="Min"
                  aria-label="Minimum price in KES"
                  value={min}
                  onChange={(event) => setMin(event.target.value)}
                />
                <input
                  type="number"
                  min="0"
                  inputMode="numeric"
                  placeholder="Max"
                  aria-label="Maximum price in KES"
                  value={max}
                  onChange={(event) => setMax(event.target.value)}
                />
              </div>
              {min && max && Number(min) > Number(max) && (
                <p className="shop-field-error">Minimum must be below maximum.</p>
              )}
              <button type="submit" className="browse-price-apply">
                Apply price <ChevronRight size={14} />
              </button>
            </form>
            {facets.counts.reviewed > 0 && (
              <fieldset className="shop-facet-group">
                <legend>Customer rating</legend>
                {["4.5", "4"].map((rating) => (
                  <button
                    key={rating}
                    type="button"
                    className={`shop-facet-option ${selected.rating === rating ? "selected" : ""}`}
                    onClick={() => change({ rating: selected.rating === rating ? "" : rating })}
                  >
                    <span className="shop-stars">
                      <Star size={14} fill="currentColor" /> {rating} & up
                    </span>
                  </button>
                ))}
              </fieldset>
            )}
            <fieldset className="shop-facet-group">
              <legend>Availability & offers</legend>
              {facets.counts.inStock > 0 && (
                <label className="shop-check">
                  <input
                    type="checkbox"
                    checked={selected.stock === "1"}
                    onChange={(event) => change({ stock: event.target.checked ? "1" : "" })}
                  />
                  <span>In stock</span>
                  <span className="shop-facet-count">{facets.counts.inStock}</span>
                </label>
              )}
              {facets.counts.onSale > 0 && (
                <label className="shop-check">
                  <input
                    type="checkbox"
                    checked={selected.sale === "1"}
                    onChange={(event) => change({ sale: event.target.checked ? "1" : "" })}
                  />
                  <span>On sale</span>
                  <span className="shop-facet-count">{facets.counts.onSale}</span>
                </label>
              )}
            </fieldset>
          </div>
          <div className="shop-filter-actions">
            <button
              type="button"
              className="browse-clear"
              onClick={() => {
                setMin("");
                setMax("");
                if (filterOpen) setDraft({ ...draft, ...EMPTY });
                else go({ ...filters, ...EMPTY });
              }}
            >
              Clear all
            </button>
            <button
              type="button"
              className="shop-show-results"
              disabled={Boolean(min && max && Number(min) > Number(max))}
              onClick={() => go({ ...draft, min, max })}
            >
              Show results
            </button>
          </div>
        </aside>
        <section className="browse-results" aria-label="Products">
          <div className="browse-toolbar">
            <form
              className="shop-search"
              onSubmit={(event) => {
                event.preventDefault();
                go({ ...filters, q: query.trim() });
              }}
            >
              <Search size={18} />
              <input
                value={query}
                onChange={(event) => updateSearch(event.target.value)}
                placeholder="Search products or brands"
                aria-label="Search products or brands"
              />
            </form>
            <button type="button" className="browse-filter-toggle" onClick={openFilters}>
              <SlidersHorizontal size={17} /> Filters{" "}
              {chips.length > 0 && <span>{chips.length}</span>}
            </button>
            <div className="shop-sort">
              <span>Sort by</span>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    type="button"
                    aria-label="Sort products"
                    className="flex min-h-12 min-w-42.5 items-center justify-between gap-2 rounded-lg border border-emmac-line bg-emmac-paper px-3 text-sm font-medium text-emmac-ink transition-colors hover:border-emmac-rose/50 focus-visible:outline-2 focus-visible:outline-emmac-rose"
                  >
                    {SORT_OPTIONS.find((item) => item.value === (filters.sort || "newest"))
                      ?.label || "Newest"}
                    <ChevronDown size={16} className="shrink-0 text-emmac-muted" />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuRadioGroup
                    value={filters.sort || "newest"}
                    onValueChange={(value) =>
                      go({ ...filters, sort: value === "newest" ? "" : value })
                    }
                  >
                    {SORT_OPTIONS.map((item) => (
                      <DropdownMenuRadioItem key={item.value} value={item.value}>
                        {item.label}
                      </DropdownMenuRadioItem>
                    ))}
                  </DropdownMenuRadioGroup>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
          <div className="shop-results-meta">
            <p>
              {total} {total === 1 ? "find" : "finds"} in the collection
            </p>
            {filters.category && <span>{category?.name}</span>}
          </div>
          {chips.length > 0 && (
            <div className="shop-active-filters" aria-label="Applied filters">
              {chips.map((chip) => (
                <button
                  key={chip.key}
                  type="button"
                  onClick={() => {
                    if (chip.key === "min") setMin("");
                    if (chip.key === "max") setMax("");
                    if (chip.key === "q") setQuery("");
                    go({ ...filters, [chip.key]: "" });
                  }}
                  aria-label={`Remove ${chip.label} filter`}
                >
                  {chip.label}
                  <X size={13} />
                </button>
              ))}
              <button
                type="button"
                className="shop-clear-inline"
                onClick={() => {
                  setMin("");
                  setMax("");
                  setQuery("");
                  go({ ...filters, ...EMPTY });
                }}
              >
                Clear all
              </button>
            </div>
          )}
          {isPending ? (
            <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 xl:grid-cols-4">
              {Array.from({ length: 8 }).map((_, i) => (
                <div
                  key={i}
                  className="overflow-hidden rounded-xl border border-emmac-line bg-emmac-paper"
                >
                  <div className="aspect-5/4 animate-pulse bg-emmac-pale" />
                  <div className="space-y-2 p-3">
                    <div className="h-2 w-1/3 animate-pulse rounded bg-emmac-pale" />
                    <div className="h-3 w-4/5 animate-pulse rounded bg-emmac-pale" />
                    <div className="h-3 w-1/2 animate-pulse rounded bg-emmac-pale" />
                  </div>
                </div>
              ))}
            </div>
          ) : items.length ? (
            <>
              <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 xl:grid-cols-4">
                {items.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>
              {hasNextPage ? (
                <button
                  ref={loadMore}
                  type="button"
                  className="button button-outline load-more"
                  disabled={isFetchingNextPage}
                  onClick={() => fetchNextPage()}
                >
                  {isFetchingNextPage
                    ? "Loading…"
                    : isFetchNextPageError
                      ? "Couldn’t load more. Try again"
                      : "See more beauty"}
                </button>
              ) : (
                (data?.pages.length ?? 0) > 1 && (
                  <p className="shop-end">You’ve seen all {total} finds.</p>
                )
              )}
            </>
          ) : (
            <div className="empty-state">
              <h2>{isError ? "The collection is taking a moment." : "No matches just yet."}</h2>
              <p>
                {isError
                  ? "Please refresh and try again."
                  : "Try removing a filter or searching for something else."}
              </p>
              <button
                type="button"
                className="button button-outline"
                onClick={() => {
                  setQuery("");
                  setMin("");
                  setMax("");
                  go({ ...filters, ...EMPTY });
                }}
              >
                Shop all beauty
              </button>
            </div>
          )}
        </section>
      </div>
      <BackToTop />
    </div>
  );
}
