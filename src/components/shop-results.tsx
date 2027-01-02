"use client";

import { useInfiniteQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useEffect, useRef, type ReactNode } from "react";
import { ProductCard } from "@/components/product-card";
import { useShop } from "@/components/shop-shell";
import { pageNumber, productQuery, shopHref, type CatalogFilters } from "@/lib/catalog-query";
import { apiRequest } from "@/lib/client-api";
import type { Page, ProductCard as Product } from "@/lib/types";

const gridClass = "grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 xl:grid-cols-4";
const boneClass = "animate-pulse bg-emmac-line motion-reduce:animate-none";

function ResultsFrame({ summary, children }: { summary: string; children: ReactNode }) {
  const { categoryName, chips } = useShop();
  return (
    <>
      <div className="shop-results-meta">
        <p>{summary}</p>
        {categoryName && <span>{categoryName}</span>}
      </div>
      {chips}
      {children}
    </>
  );
}

/** Placeholder cards, in the same grid as the real ones. */
export function ShopResultsSkeleton() {
  return (
    <ResultsFrame summary="Finding your beauty…">
      <div role="status">
        <span className="sr-only">Loading products…</span>
        <div aria-hidden="true" className={gridClass}>
          {Array.from({ length: 8 }, (_, i) => (
            <div
              key={i}
              className="overflow-hidden rounded-xl border border-emmac-line bg-emmac-paper"
            >
              <div className={`aspect-5/4 ${boneClass}`} />
              <div className="space-y-2.5 p-3">
                <div className={`h-2.5 w-1/3 rounded ${boneClass}`} />
                <div className={`h-3.5 w-4/5 rounded ${boneClass}`} />
                <div className={`h-4 w-1/2 rounded ${boneClass}`} />
              </div>
            </div>
          ))}
        </div>
      </div>
    </ResultsFrame>
  );
}

/** 1 … 4 5 6 … 15 */
function pageWindow(current: number, last: number) {
  const pages = [1, current - 1, current, current + 1, last];
  return [...new Set(pages.filter((page) => page >= 1 && page <= last))].sort((a, b) => a - b);
}

/**
 * Numbered links under the products. Shoppers normally just keep scrolling;
 * these are for anyone without JavaScript, and for search engines, which follow
 * links but do not scroll or press buttons.
 */
function PageLinks({
  filters,
  page,
  last,
  crawl,
}: {
  filters: CatalogFilters;
  page: number;
  last: number;
  crawl: boolean;
}) {
  if (last <= 1) return null;
  const rel = crawl ? undefined : "nofollow";
  const pages = pageWindow(page, last);
  return (
    <nav className="shop-pages" aria-label="Pages of products">
      {page > 1 && (
        <Link href={shopHref(filters, page - 1)} rel={rel} prefetch={false}>
          Previous
        </Link>
      )}
      {pages.map((number, index) => (
        <span key={number}>
          {index > 0 && number - pages[index - 1] > 1 && <i aria-hidden="true">…</i>}
          <Link
            href={shopHref(filters, number)}
            rel={rel}
            prefetch={false}
            aria-label={`Page ${number}`}
            aria-current={number === page ? "page" : undefined}
          >
            {number}
          </Link>
        </span>
      ))}
      {page < last && (
        <Link href={shopHref(filters, page + 1)} rel={rel} prefetch={false}>
          Next
        </Link>
      )}
    </nav>
  );
}

/** The products for one set of filters, with infinite scroll. */
export function ShopResults({
  initial,
  filters,
  crawlPages = false,
}: {
  initial: Page<Product> | null;
  filters: CatalogFilters;
  /** Whether search engines should follow the page links (not for filter combinations). */
  crawlPages?: boolean;
}) {
  // ?page=3 opens there, and scrolling continues from it.
  const firstPage = pageNumber(filters.page);
  const { isNavigating, clearAll } = useShop();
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
    initialPageParam: firstPage,
    queryFn: ({ pageParam }) =>
      apiRequest<Page<Product>>(`products?${productQuery(filters, pageParam)}`),
    getNextPageParam: (last) => (last.meta.hasNextPage ? last.meta.page + 1 : undefined),
    initialData: initial ? { pages: [initial], pageParams: [firstPage] } : undefined,
    retry: 1,
  });
  const loadMore = useRef<HTMLDivElement>(null);
  // Infinite scroll: fetch the next page shortly before the loader comes into
  // view. After a failure it stops, and a retry button takes the loader's place.
  const autoLoad = hasNextPage && !isFetching && !isFetchNextPageError && !isNavigating;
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

  // Never leave the previous products up while the next ones load.
  if (isPending || isNavigating) return <ShopResultsSkeleton />;

  return (
    <ResultsFrame summary={`${total} ${total === 1 ? "find" : "finds"} in the collection`}>
      {items.length ? (
        <>
          <div className={gridClass}>
            {items.map((product, index) => (
              // The first row is on screen at once on a phone: do not lazy-load it.
              <ProductCard key={product.id} product={product} eager={index < 2} />
            ))}
          </div>
          {hasNextPage ? (
            isFetchNextPageError && !isFetchingNextPage ? (
              <button
                type="button"
                className="button button-outline load-more"
                onClick={() => fetchNextPage()}
              >
                Couldn’t load more. Try again
              </button>
            ) : (
              <div ref={loadMore} className="shop-loader" role="status">
                {isFetchingNextPage && <span className="sr-only">Loading more products…</span>}
                <i aria-hidden="true" />
                <i aria-hidden="true" />
                <i aria-hidden="true" />
                <i aria-hidden="true" />
              </div>
            )
          ) : (
            firstPage === 1 &&
            (data?.pages.length ?? 0) > 1 && (
              <p className="shop-end">You’ve seen all {total} finds.</p>
            )
          )}
          <PageLinks
            filters={filters}
            page={firstPage}
            last={data?.pages[0]?.meta.pages ?? 1}
            crawl={crawlPages}
          />
        </>
      ) : (
        <div className="empty-state">
          <h2>{isError ? "The collection is taking a moment." : "No matches just yet."}</h2>
          <p>
            {isError
              ? "Please refresh and try again."
              : "Try removing a filter or searching for something else."}
          </p>
          <button type="button" className="button button-outline" onClick={clearAll}>
            Shop all beauty
          </button>
        </div>
      )}
    </ResultsFrame>
  );
}
