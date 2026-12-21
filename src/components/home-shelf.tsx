"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";
import { ProductCard } from "@/components/product-card";
import type { ProductCard as Product } from "@/lib/types";

export type Shelf = {
  id: string;
  name: string;
  slug: string;
  subtitle?: string;
  products: Product[];
};

/** The small line above each shelf's title, and where "See all" goes. */
const SHELF_META: Record<string, { eyebrow: string; href: string }> = {
  "new-arrivals": { eyebrow: "Just landed", href: "/shop" },
  trending: { eyebrow: "Loved this week", href: "/shop" },
  bestsellers: { eyebrow: "Customer favourites", href: "/shop?sort=bestselling" },
  "on-sale": { eyebrow: "Limited-time prices", href: "/shop?sale=1" },
};

/**
 * One home-page shelf: a row of product cards that swipes on a phone and
 * scrolls with arrows on a laptop. A short shelf (four or fewer) simply sits
 * as a grid on wide screens.
 */
export function HomeShelf({ shelf, hidden = false }: { shelf: Shelf; hidden?: boolean }) {
  const row = useRef<HTMLUListElement>(null);
  const [edges, setEdges] = useState({ start: true, end: false });
  const meta = SHELF_META[shelf.slug] ?? { eyebrow: "Picked for you", href: "/shop" };
  const headingId = `shelf-${shelf.slug}`;

  useEffect(() => {
    const el = row.current;
    if (!el) return;
    const update = () =>
      setEdges({
        start: el.scrollLeft <= 4,
        end: el.scrollLeft + el.clientWidth >= el.scrollWidth - 4,
      });
    update();
    el.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      el.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);

  const page = (direction: 1 | -1) => {
    const el = row.current;
    if (el) el.scrollBy({ left: direction * el.clientWidth * 0.9, behavior: "smooth" });
  };
  const scrolls = !(edges.start && edges.end);

  return (
    <section className={hidden ? "hidden" : "mt-14 sm:mt-18"} aria-labelledby={headingId}>
      <div className="mb-5 flex items-end justify-between gap-3 sm:mb-6">
        <div className="min-w-0 flex-1">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-emmac-rose">
            {meta.eyebrow}
          </p>
          <h2
            id={headingId}
            className="mt-1 font-emmac-display text-[clamp(1.8rem,2.8vw,2.4rem)] leading-tight text-emmac-berry"
          >
            {shelf.name}
          </h2>
          {shelf.subtitle && (
            <p className="mt-1.5 text-sm text-emmac-muted sm:text-base">{shelf.subtitle}</p>
          )}
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {scrolls && (
            <div className="hidden gap-2 lg:flex">
              <button
                type="button"
                onClick={() => page(-1)}
                disabled={edges.start}
                aria-label={`Scroll ${shelf.name} back`}
                className="flex size-11 items-center justify-center rounded-full border border-emmac-line bg-emmac-paper text-emmac-ink transition-colors hover:border-emmac-rose hover:text-emmac-rose disabled:opacity-35 disabled:hover:border-emmac-line disabled:hover:text-emmac-ink"
              >
                <ChevronLeft size={18} aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => page(1)}
                disabled={edges.end}
                aria-label={`Scroll ${shelf.name} forward`}
                className="flex size-11 items-center justify-center rounded-full border border-emmac-line bg-emmac-paper text-emmac-ink transition-colors hover:border-emmac-rose hover:text-emmac-rose disabled:opacity-35 disabled:hover:border-emmac-line disabled:hover:text-emmac-ink"
              >
                <ChevronRight size={18} aria-hidden="true" />
              </button>
            </div>
          )}
          <Link
            href={meta.href}
            className="inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-emmac-rose hover:text-emmac-berry"
          >
            See all <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </div>
      </div>
      <ul
        ref={row}
        // Bleeds to the screen edge (the page container's margin) below a laptop
        // width, so the next card peeks in and hints at the swipe.
        className="-mx-4.5 flex snap-x snap-mandatory scroll-px-4.5 gap-3 overflow-x-auto px-4.5 pb-2 scrollbar-none sm:gap-4 md:-mx-6 md:scroll-px-6 md:px-6 lg:mx-0 lg:scroll-px-0 lg:px-0 [&::-webkit-scrollbar]:hidden"
      >
        {shelf.products.map((product) => (
          <li
            key={product.id}
            className="w-[44%] shrink-0 snap-start sm:w-[30%] lg:w-[calc((100%-3*1rem)/4)]"
          >
            <ProductCard product={product} className="h-full" />
          </li>
        ))}
      </ul>
    </section>
  );
}
