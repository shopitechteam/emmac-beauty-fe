"use client";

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
import { useParams, useRouter, useSearchParams } from "next/navigation";
import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useOptimistic,
  useRef,
  useState,
  useTransition,
  type ReactNode,
} from "react";
import { shopHref, shopIntro, type CatalogFilters } from "@/lib/catalog-query";
import { categoryPath, money } from "@/lib/site";
import { BackToTop } from "@/components/back-to-top";
import { MobileAppBar } from "@/components/mobile-app-bar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { CatalogFacets } from "@/lib/types";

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

type ShopContextValue = {
  /** A filter, sort, search or category was just chosen and its products are on the way. */
  isNavigating: boolean;
  categoryName?: string;
  /** The removable chips for the applied filters. */
  chips: ReactNode;
  clearAll: () => void;
};

const ShopContext = createContext<ShopContextValue | null>(null);

export function useShop() {
  const value = useContext(ShopContext);
  if (!value) throw new Error("useShop must be used inside ShopShell");
  return value;
}

/**
 * Everything around the products: heading, category links, filters, search and
 * sort. It lives in the shop layout, so it stays put between shop pages while
 * only the products (children) load.
 */
export function ShopShell({
  facets,
  categoryIntros,
  children,
}: {
  facets: CatalogFacets;
  /** Category descriptions by slug, for the categories that have one. */
  categoryIntros: Record<string, string>;
  children: ReactNode;
}) {
  const params = useParams<{ category?: string }>();
  const searchParams = useSearchParams();
  const filters = useMemo<CatalogFilters>(
    () => ({ ...Object.fromEntries(searchParams), category: params.category }),
    [searchParams, params.category],
  );
  const router = useRouter();
  // While products load, `applied` is already the choice just made, so the
  // heading and filters answer at once.
  const [isNavigating, startNavigation] = useTransition();
  const [applied, setApplied] = useOptimistic(filters);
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
  // The shell outlives a page change, so the price boxes follow the URL's prices.
  const urlPrice = `${filters.min || ""}-${filters.max || ""}`;
  const [syncedPrice, setSyncedPrice] = useState(urlPrice);
  if (urlPrice !== syncedPrice) {
    setSyncedPrice(urlPrice);
    setMin(filters.min || "");
    setMax(filters.max || "");
  }
  useEffect(
    () => () => {
      if (searchTimer.current) clearTimeout(searchTimer.current);
    },
    [],
  );
  const layout = useRef<HTMLDivElement>(null);
  // On phones and tablets a compact bar takes over once the toolbar has
  // scrolled up behind the 54px app bar.
  const toolbar = useRef<HTMLDivElement>(null);
  const [toolbarPassed, setToolbarPassed] = useState(false);
  useEffect(() => {
    if (!toolbar.current) return;
    const observer = new IntersectionObserver(
      ([entry]) => setToolbarPassed(!entry.isIntersecting && entry.boundingClientRect.top < 54),
      { rootMargin: "-54px 0px 0px 0px" },
    );
    observer.observe(toolbar.current);
    return () => observer.disconnect();
  }, []);
  const selected = filterOpen ? draft : applied;
  const category = facets.categories.find((item) => item.slug === selected.category);
  const appliedCategory = facets.categories.find((item) => item.slug === applied.category);
  const brandName = facets.brands.find((brand) => brand.slug === applied.brand)?.name;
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
  // Home › Shop › Skincare › Serums, or Home › Shop › a brand. Same trail as the
  // breadcrumb structured data in shop-listing.tsx.
  const trail: Array<{ name: string; href: string }> = [];
  for (
    let item = appliedCategory;
    item && trail.length < 5;
    item = item.parentId ? categoryById.get(item.parentId) : undefined
  ) {
    trail.unshift({ name: item.name, href: categoryPath(item.slug) });
  }
  if (!applied.category && !applied.q && applied.brand && brandName)
    trail.push({ name: brandName, href: shopHref({ brand: applied.brand }) });
  const chips: Array<{ key: keyof CatalogFilters; label: string }> = [
    ...(applied.q ? [{ key: "q" as const, label: `Search: ${applied.q}` }] : []),
    ...(applied.category
      ? [{ key: "category" as const, label: appliedCategory?.name || applied.category }]
      : []),
    ...(applied.brand
      ? [
          {
            key: "brand" as const,
            label:
              facets.brands.find((brand) => brand.slug === applied.brand)?.name || applied.brand,
          },
        ]
      : []),
    ...(applied.min ? [{ key: "min" as const, label: `From ${money(Number(applied.min))}` }] : []),
    ...(applied.max ? [{ key: "max" as const, label: `Up to ${money(Number(applied.max))}` }] : []),
    ...(applied.rating ? [{ key: "rating" as const, label: `${applied.rating}★ & up` }] : []),
    ...(applied.stock ? [{ key: "stock" as const, label: "In stock" }] : []),
    ...(applied.sale ? [{ key: "sale" as const, label: "On sale" }] : []),
  ];

  // Category links keep the applied filters for shoppers. Those combinations are
  // not pages worth crawling, so they are marked nofollow.
  const railRel = shopHref({ ...applied, category: "" }) === "/shop" ? undefined : "nofollow";
  function cancelSearchTimer() {
    if (searchTimer.current) clearTimeout(searchTimer.current);
    searchTimer.current = null;
  }
  function go(next: CatalogFilters, replace = false) {
    cancelSearchTimer();
    setFilterOpen(false);
    // A new choice starts again from page 1.
    const href = shopHref(next);
    // Filters stay on screen while scrolling, so return to the start of the
    // results rather than the top of the page, and only when they are above.
    if (layout.current && layout.current.getBoundingClientRect().top < 0)
      layout.current.scrollIntoView({ behavior: "instant", block: "start" });
    startNavigation(() => {
      setApplied(next);
      if (replace) router.replace(href, { scroll: false });
      else router.push(href, { scroll: false });
    });
  }
  function updateSearch(value: string) {
    setQuery(value);
    if (searchTimer.current) clearTimeout(searchTimer.current);
    searchTimer.current = setTimeout(() => {
      searchTimer.current = null;
      const nextSearch = value.trim();
      if (nextSearch !== (applied.q || "")) go({ ...applied, q: nextSearch }, true);
    }, 400);
  }
  function change(patch: Partial<CatalogFilters>) {
    if (filterOpen) setDraft((current) => ({ ...current, ...patch }));
    else go({ ...applied, ...patch });
  }
  function openFilters() {
    setDraft(applied);
    setMin(applied.min || "");
    setMax(applied.max || "");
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

  function clearAll() {
    setMin("");
    setMax("");
    setQuery("");
    go({ ...applied, ...EMPTY });
  }

  const shop: ShopContextValue = {
    isNavigating,
    categoryName: appliedCategory?.name,
    clearAll,
    chips: chips.length > 0 && (
      <div className="shop-active-filters" aria-label="Applied filters">
        {chips.map((chip) => (
          <button
            key={chip.key}
            type="button"
            onClick={() => {
              if (chip.key === "min") setMin("");
              if (chip.key === "max") setMax("");
              if (chip.key === "q") setQuery("");
              go({ ...applied, [chip.key]: "" });
            }}
            aria-label={`Remove ${chip.label} filter`}
          >
            {chip.label}
            <X size={13} />
          </button>
        ))}
        <button type="button" className="shop-clear-inline" onClick={clearAll}>
          Clear all
        </button>
      </div>
    ),
  };

  // Shown in the toolbar and again in the sticky bar.
  const filterAndSort = (
    <>
      <button type="button" className="browse-filter-toggle" onClick={openFilters}>
        <SlidersHorizontal size={17} /> Filters {chips.length > 0 && <span>{chips.length}</span>}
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
              {SORT_OPTIONS.find((item) => item.value === (applied.sort || "newest"))?.label ||
                "Newest"}
              <ChevronDown size={16} className="shrink-0 text-emmac-muted" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuRadioGroup
              value={applied.sort || "newest"}
              onValueChange={(value) => go({ ...applied, sort: value === "newest" ? "" : value })}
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
    </>
  );

  const content = (
    <div className="container flow-page browse-page shop-rework">
      {trail.length > 0 ? (
        <nav aria-label="Breadcrumb" className="shop-breadcrumb-nav">
          <ol className="breadcrumbs pdp-breadcrumbs">
            {[{ name: "Home", href: "/" }, { name: "Shop", href: "/shop" }, ...trail].map(
              (crumb, index, all) => (
                <li key={crumb.href} className="flex min-w-0 items-center gap-2.25">
                  {index > 0 && <ChevronRight size={15} aria-hidden="true" />}
                  {index < all.length - 1 ? (
                    <Link href={crumb.href}>{crumb.name}</Link>
                  ) : (
                    <span aria-current="page">{crumb.name}</span>
                  )}
                </li>
              ),
            )}
          </ol>
        </nav>
      ) : (
        <Link href="/" className="flow-back">
          <ArrowLeft size={16} /> Home
        </Link>
      )}
      <header className="shop-hero">
        <div>
          <span className="eyebrow">EMMAC BEAUTY / THE COLLECTION</span>
          <h1>
            {category?.name ||
              (applied.q
                ? `Results for “${applied.q}”`
                : brandName || "Shop skincare, makeup and beauty")}
          </h1>
          <p>
            {shopIntro(
              applied,
              categoryIntros[applied.category || ""],
              brandName,
              appliedCategory && {
                ...appliedCategory,
                parentName: categoryById.get(appliedCategory.parentId ?? "")?.name,
              },
            )}
          </p>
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
            href={shopHref({ ...applied, category: "" })}
            rel={railRel}
            className={!applied.category ? "selected" : ""}
            aria-current={!applied.category ? "page" : undefined}
            onNavigate={(event) => {
              event.preventDefault();
              go({ ...applied, category: "" });
            }}
          >
            All beauty
          </Link>
          {rootCategories.map((item) => (
            <Link
              key={item.id}
              href={shopHref({ ...applied, category: item.slug })}
              rel={railRel}
              className={activeCategoryIds.has(item.id) ? "selected" : ""}
              aria-current={applied.category === item.slug ? "page" : undefined}
              onNavigate={(event) => {
                event.preventDefault();
                go({ ...applied, category: item.slug });
              }}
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
                else go({ ...applied, ...EMPTY });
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
          <div className="browse-toolbar" ref={toolbar}>
            <form
              className="shop-search"
              onSubmit={(event) => {
                event.preventDefault();
                go({ ...applied, q: query.trim() });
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
            {filterAndSort}
          </div>
          <ShopContext value={shop}>{children}</ShopContext>
        </section>
      </div>
      <BackToTop />
    </div>
  );

  return (
    <>
      <MobileAppBar
        title={appliedCategory?.name ?? "Shop"}
        backHref={applied.category ? "/shop" : "/"}
      />
      <div
        className={`shop-sticky-bar ${toolbarPassed ? "is-visible" : ""}`}
        role="group"
        aria-label="Filter and sort"
        inert={!toolbarPassed}
      >
        <div className="container">{filterAndSort}</div>
      </div>
      {content}
    </>
  );
}
