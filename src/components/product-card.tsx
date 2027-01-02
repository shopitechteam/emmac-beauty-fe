import Image from "next/image";
import Link from "next/link";
import { Star } from "lucide-react";
import type { ProductCard as ProductCardType } from "@/lib/types";
import { isSample } from "@/lib/samples";
import { canOptimizeImage, money } from "@/lib/site";
import { cn } from "@/lib/utils";

export function ProductCard({
  product,
  className,
  eager = false,
}: {
  product: ProductCardType;
  className?: string;
  /** For cards in the first view, whose picture should not wait for lazy loading. */
  eager?: boolean;
}) {
  const sale = Boolean(product.isOnSale || (product.discountPercent || 0) > 0);
  const status =
    product.stockState === "onRequest"
      ? "On request"
      : product.stockState === "low"
        ? "Low stock"
        : product.stockState === "out" || !product.inStock
          ? "Unavailable"
          : "";
  const hasReviews = (product.reviewCount || 0) > 0;
  const hasOptions = (product.variantCount || 0) > 1;
  const rating = (
    <>
      <Star size={12} className="fill-amber-400 text-amber-400" aria-hidden="true" />
      {product.ratingAverage?.toFixed(1)}
      <span className="font-normal text-emmac-muted">({product.reviewCount})</span>
    </>
  );

  return (
    <Link
      href={`/products/${product.slug}`}
      prefetch={isSample(product.id) ? false : undefined}
      aria-label={`View ${product.name}`}
      className={cn(
        "group flex min-w-0 flex-col overflow-hidden rounded-xl border border-emmac-line bg-emmac-paper transition-[border-color,box-shadow] duration-200 hover:border-emmac-rose/50 hover:shadow-[0_8px_24px_#6b263e12] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emmac-rose",
        className,
      )}
    >
      <div className="relative aspect-5/4 overflow-hidden bg-emmac-pale">
        {product.imageUrl ? (
          <Image
            src={product.imageUrl}
            alt={product.brand ? `${product.name} by ${product.brand}` : product.name}
            fill
            loading={eager ? "eager" : undefined}
            fetchPriority={eager ? "high" : undefined}
            unoptimized={!canOptimizeImage(product.imageUrl)}
            className="object-contain p-2 transition-transform duration-300 group-hover:scale-[1.04]"
            sizes="(max-width: 600px) 47vw, (max-width: 1100px) 30vw, 22vw"
          />
        ) : (
          <span className="flex h-full items-center justify-center font-emmac-display text-3xl font-bold tracking-tight text-emmac-rose">
            emmac<span className="text-emmac-pink">.</span>
          </span>
        )}
        {(sale || status) && (
          <div className="absolute top-2 left-2 flex flex-col items-start gap-1">
            {sale && (
              <span className="rounded-md bg-emmac-berry px-2 py-1 text-[10px] font-bold text-white shadow-sm">
                {(product.discountPercent || 0) > 0
                  ? `Up to ${product.discountPercent}% off`
                  : "On sale"}
              </span>
            )}
            {status && (
              <span className="rounded-md bg-emmac-paper/95 px-2 py-1 text-[10px] font-semibold text-emmac-ink shadow-sm">
                {status}
              </span>
            )}
          </div>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-1 px-3 py-2.5 sm:py-3">
        <div className="flex min-w-0 items-center justify-between gap-2">
          <span className="truncate text-[10px] font-bold uppercase tracking-[0.12em] text-emmac-rose">
            {product.brand}
          </span>
          {hasReviews && (
            <span className="hidden shrink-0 items-center gap-1 text-xs font-semibold text-emmac-ink sm:inline-flex">
              {rating}
            </span>
          )}
        </div>
        <h3 className="line-clamp-1 sm:line-clamp-2 text-sm font-semibold leading-snug text-emmac-ink sm:text-[15px]">
          {product.name}
        </h3>
        {/* Phones: the card is too narrow to share the brand and price rows. */}
        {(hasReviews || hasOptions) && (
          <div className="flex items-center gap-1 text-[11px] whitespace-nowrap text-emmac-muted sm:hidden">
            {hasReviews && (
              <span className="inline-flex items-center gap-0.5 font-semibold text-emmac-ink">
                {rating}
              </span>
            )}
            {hasReviews && hasOptions && <span aria-hidden="true">·</span>}
            {hasOptions && <span>{product.variantCount} options</span>}
          </div>
        )}
        <div className="mt-auto flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5 pt-1">
          {hasOptions && <span className="text-[11px] text-emmac-muted">From</span>}
          <strong className="text-[15px] font-bold text-emmac-ink sm:text-base">
            {money(product.minPrice)}
          </strong>
          {hasOptions && (
            <span className="ml-auto hidden text-[11px] text-emmac-muted sm:inline">
              {product.variantCount} options
            </span>
          )}
        </div>
      </div>
    </Link>
  );
}
