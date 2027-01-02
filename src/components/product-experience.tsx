"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Maximize2,
  PackageCheck,
  Play,
  ShieldCheck,
  ShoppingBag,
  Share2,
  Star,
  Truck,
  Zap,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { apiRequest } from "@/lib/client-api";
import { cartQuantity } from "@/lib/cart";
import { shopHref } from "@/lib/catalog-query";
import { canOptimizeImage, money } from "@/lib/site";
import { flyToBag } from "@/lib/fly-to-bag";
import type {
  Cart,
  Page,
  Product,
  ProductCard,
  Review,
  ReviewStats,
  StockState,
  Variant,
} from "@/lib/types";
import { ProductCard as RelatedCard } from "@/components/product-card";
import { ProductSlides } from "@/components/product-slides";
import { ProductReviews } from "@/components/product-reviews";
import { PdpStockBadge } from "@/components/pdp-stock-badge";
import { NotifyButton, NotifyDetails, useStockAlert } from "@/components/stock-alert";
import { MobileAppBar } from "@/components/mobile-app-bar";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

function variantLabel(variant: Variant) {
  return (
    variant.attributes
      ?.map((attribute) => attribute.value || attribute.name)
      .filter(Boolean)
      .join(" · ") || variant.sku
  );
}

function isSoldOut(variant: Variant) {
  return !variant.isOnRequest && variant.stock <= 0;
}

export function ProductExperience({
  product,
  initialVariantId,
  backHref,
  descriptionHtml,
  related,
  reviews,
  reviewStats,
}: {
  product: Product;
  /** The option the page opens on: the one in ?variant=, or the cheapest in stock. */
  initialVariantId: string;
  backHref: string;
  descriptionHtml: string;
  related: ProductCard[];
  reviews: Page<Review> | null;
  reviewStats: ReviewStats | null;
}) {
  const router = useRouter();
  const client = useQueryClient();
  const variants = product.variants?.filter((variant) => variant.isActive) ?? [];
  const [selectedId, setSelectedId] = useState(initialVariantId);
  const [quantity, setQuantity] = useState(1);
  const [currentImage, setCurrentImage] = useState(0);
  const [shareFeedback, setShareFeedback] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);
  const galleryStage = useRef<HTMLDivElement>(null);
  const thumbnails = useRef<HTMLDivElement>(null);
  const selected = variants.find((variant) => variant.id === selectedId);
  const { data: cart, isPending: cartPending } = useQuery({
    queryKey: ["cart"],
    queryFn: () => apiRequest<Cart>("cart"),
  });
  const existingLine = cart?.lines.find(
    (line) => line.productId === product.id && line.variantId === selectedId,
  );
  const bagCount = cartQuantity(cart);
  const isInBag = Boolean(existingLine);
  const images = Array.from(
    new Set(
      [
        ...(selected?.imageUrls?.length
          ? selected.imageUrls
          : variants.flatMap((variant) => variant.imageUrls ?? [])),
        product.heroImageUrl,
      ].filter(Boolean),
    ),
  );
  const slides = [
    ...(selected?.video?.url
      ? [
          {
            kind: "video" as const,
            src: selected.video.url,
            poster: selected.video.posterUrl || images[0],
          },
        ]
      : []),
    ...images.map((src) => ({ kind: "image" as const, src, poster: src })),
  ];
  const slide = slides[currentImage] ?? slides[0];
  // Alt text staff wrote for each picture, when it says more than the bare product name.
  const fallbackAlt = `${product.name} by ${product.brand}`;
  const altFor = (src: string) => {
    const written = product.variants
      ?.flatMap((variant) => variant.images ?? [])
      .find((image) => image.url === src)
      ?.alt?.trim();
    return written && written.toLowerCase() !== product.name.toLowerCase() ? written : fallbackAlt;
  };
  const specifications =
    product.specifications?.flatMap((spec, index) =>
      typeof spec.key === "string" && typeof spec.value === "string"
        ? [{ id: `${index}-key`, key: spec.key, value: spec.value }]
        : Object.entries(spec).map(([key, value]) => ({ id: `${index}-${key}`, key, value })),
    ) ?? [];
  const available = !!selected && (selected.isOnRequest || selected.stock >= quantity);
  const stockState: StockState =
    selected?.stockState ??
    (selected?.stock && selected.stock > 0 ? "in" : selected?.isOnRequest ? "onRequest" : "out");
  const soldOut = stockState === "out" && Boolean(selected);
  const alert = useStockAlert({
    productId: product.id,
    slug: product.slug,
    variantId: selectedId,
    soldOut,
  });
  const compare =
    selected?.compareAtPrice && selected.compareAtPrice > selected.price
      ? selected.compareAtPrice
      : undefined;
  const savingPercent = compare && selected ? Math.round((1 - selected.price / compare) * 100) : 0;
  const add = useMutation({
    mutationFn: ({ destination }: { destination: "bag" | "checkout"; source?: HTMLElement }) =>
      apiRequest<Cart>("cart/items", {
        method: "POST",
        body: JSON.stringify({ productId: product.id, variantId: selectedId, quantity }),
      }).then((cart) => ({ cart, destination })),
    onSuccess: async ({ cart, destination }, variables) => {
      await client.cancelQueries({ queryKey: ["cart"] });
      client.setQueryData(["cart"], cart);
      if (destination === "checkout") router.push("/checkout");
      else {
        const galleryRect = galleryStage.current?.getBoundingClientRect();
        const galleryIsVisible =
          galleryRect && galleryRect.bottom > 0 && galleryRect.top < window.innerHeight;
        flyToBag(
          galleryIsVisible ? galleryStage.current : (variables.source ?? null),
          selected?.imageUrls?.[0] || product.heroImageUrl,
        );
      }
    },
  });
  const shareProduct = async () => {
    const url = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({ title: product.name, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      setShareFeedback("Link copied to clipboard");
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
      setShareFeedback("Could not copy the link. You can copy it from your browser address bar.");
    }
  };
  const chooseVariant = (id: string) => {
    setSelectedId(id);
    setCurrentImage(0);
    setQuantity(1);
    // Keep the address on the chosen option, so sharing or reloading opens it again.
    const url = new URL(window.location.href);
    url.searchParams.set("variant", id);
    window.history.replaceState(null, "", url);
  };
  // Keep the thumbnail of the picture on show in sight.
  useEffect(() => {
    const row = thumbnails.current;
    const active = row?.children[currentImage];
    if (!row || !(active instanceof HTMLElement)) return;
    row.scrollTo({
      left: active.offsetLeft - row.offsetLeft - (row.clientWidth - active.offsetWidth) / 2,
      behavior: "smooth",
    });
  }, [currentImage]);
  const moveImage = (direction: number) =>
    setCurrentImage((index) => (index + direction + slides.length) % slides.length);

  return (
    <>
      <MobileAppBar
        title="Product details"
        titleAs="p"
        backHref={backHref}
        endAction={
          <Link
            href="/cart"
            aria-label={
              bagCount
                ? `Shopping bag, ${bagCount} ${bagCount === 1 ? "item" : "items"}`
                : "Shopping bag, empty"
            }
            className="relative grid size-11 place-items-center rounded-full text-emmac-berry active:bg-emmac-pale"
            data-bag-target
          >
            <ShoppingBag size={21} aria-hidden="true" />
            {bagCount > 0 && (
              <span key={bagCount} className="bag-count" aria-hidden="true">
                {bagCount > 99 ? "99+" : bagCount}
              </span>
            )}
          </Link>
        }
      />
      <section className="container pdp-layout">
        <div className="pdp-gallery">
          <div className="pdp-stage" ref={galleryStage}>
            {slides.length ? (
              <ProductSlides key={selectedId} index={currentImage} onIndexChange={setCurrentImage}>
                {slides.map((item, index) =>
                  item.kind === "video" ? (
                    <video
                      key={item.src}
                      src={item.src}
                      poster={item.poster}
                      controls
                      playsInline
                      preload="metadata"
                      aria-label={`${product.name} product video`}
                    />
                  ) : (
                    <button
                      key={item.src}
                      type="button"
                      onClick={() => dialog.current?.showModal()}
                      aria-label="Enlarge product image"
                      tabIndex={index === currentImage ? undefined : -1}
                      className="pdp-stage-open"
                    >
                      <Image
                        src={item.src}
                        alt={altFor(item.src)}
                        fill
                        unoptimized={!canOptimizeImage(item.src)}
                        // The next picture is ready before a swipe reaches it.
                        {...(index === 0
                          ? { preload: true, fetchPriority: "high" }
                          : {
                              loading: index <= currentImage + 1 ? "eager" : "lazy",
                              fetchPriority: "low",
                            })}
                        sizes="(max-width: 800px) 100vw, 56vw"
                      />
                      <span>
                        <Maximize2 size={16} /> View larger
                      </span>
                    </button>
                  ),
                )}
              </ProductSlides>
            ) : (
              <div className="detail-placeholder">
                emmac<span>.</span>
              </div>
            )}
            {slides.length > 1 && slide.kind === "image" && (
              <div className="pdp-stage-dots" aria-hidden="true">
                {slides.map((item, index) => (
                  <i
                    key={`${item.kind}-${item.src}`}
                    className={index === currentImage ? "is-active" : undefined}
                  />
                ))}
              </div>
            )}
            {slides.length > 1 && (
              <div className="pdp-stage-controls">
                <button type="button" onClick={() => moveImage(-1)} aria-label="Previous image">
                  <ChevronLeft size={20} />
                </button>
                <button type="button" onClick={() => moveImage(1)} aria-label="Next image">
                  <ChevronRight size={20} />
                </button>
              </div>
            )}
          </div>
          {slides.length > 1 && (
            <div className="pdp-thumbnails" aria-label="Product images" ref={thumbnails}>
              {slides.map((item, index) => (
                <button
                  key={`${item.kind}-${item.src}`}
                  type="button"
                  className={index === currentImage ? "is-active" : ""}
                  onClick={() => setCurrentImage(index)}
                  aria-label={`Show product ${item.kind} ${index + 1}`}
                  aria-current={index === currentImage ? "true" : undefined}
                >
                  {item.poster ? (
                    <Image
                      src={item.poster}
                      alt=""
                      fill
                      unoptimized={!canOptimizeImage(item.poster)}
                      sizes="80px"
                    />
                  ) : (
                    <Play size={21} />
                  )}
                  {item.kind === "video" && (
                    <span className="pdp-video-badge">
                      <Play size={13} fill="currentColor" />
                    </span>
                  )}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="pdp-info">
          {product.brandSlug ? (
            <Link href={shopHref({ brand: product.brandSlug })} className="eyebrow hover:underline">
              {product.brand}
            </Link>
          ) : (
            <span className="eyebrow">{product.brand}</span>
          )}
          <h1>{product.name}</h1>
          <a href="#reviews" className="pdp-rating-link">
            {(reviewStats?.totalReviews || 0) > 0 ? (
              <>
                <span className="pdp-stars" aria-hidden="true">
                  {Array.from({ length: 5 }, (_, i) => (
                    <Star
                      key={i}
                      size={15}
                      fill={
                        i < Math.round(reviewStats?.averageRating || 0) ? "currentColor" : "none"
                      }
                    />
                  ))}
                </span>
                <strong>{reviewStats?.averageRating.toFixed(1)}</strong>
                <span>
                  {reviewStats?.totalReviews}{" "}
                  {reviewStats?.totalReviews === 1 ? "review" : "reviews"}
                </span>
              </>
            ) : (
              <span>Be the first to review</span>
            )}
          </a>
          {product.shortDescription && <p className="pdp-summary">{product.shortDescription}</p>}
          <div className="pdp-price-box">
            <div className="pdp-price-line">
              <strong>{money(selected?.price ?? product.minPrice)}</strong>
              {compare && <s>{money(compare)}</s>}
              {savingPercent > 0 && <span className="pdp-saving">Save {savingPercent}%</span>}
            </div>
          </div>
          {selected && <PdpStockBadge state={stockState} stock={selected.stock} />}

          {variants.length > 1 && (
            <fieldset className="pdp-variants">
              <legend>
                Choose {variants[0].attributes?.[0]?.name?.toLowerCase() || "an option"}
              </legend>
              {variants.length <= 4 ? (
                <div className="pdp-variant-chips">
                  {variants.map((variant) => (
                    <button
                      key={variant.id}
                      type="button"
                      onClick={() => chooseVariant(variant.id)}
                      aria-pressed={selectedId === variant.id}
                    >
                      <strong>{variantLabel(variant)}</strong>
                      <span>
                        {money(variant.price)}
                        {isSoldOut(variant) && " · Sold out"}
                      </span>
                    </button>
                  ))}
                </div>
              ) : (
                <Select value={selectedId} onValueChange={chooseVariant}>
                  <SelectTrigger aria-label="Choose a product option" className="min-h-12">
                    <SelectValue placeholder="Choose an option" />
                  </SelectTrigger>
                  <SelectContent>
                    {variants.map((variant) => (
                      <SelectItem key={variant.id} value={variant.id}>
                        {variantLabel(variant)} · {money(variant.price)}
                        {isSoldOut(variant) && " · Sold out"}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            </fieldset>
          )}
          {selected?.attributes?.length ? (
            <div className="pdp-attributes">
              {selected.attributes.map((attribute, index) => (
                <div key={`${attribute.name}-${index}`}>
                  <span>{attribute.name}</span>
                  <strong>{attribute.value}</strong>
                </div>
              ))}
            </div>
          ) : null}
          {soldOut ? (
            <div className="pdp-purchase">
              <NotifyButton alert={alert} className="w-full" />
              <NotifyDetails alert={alert} />
              {isInBag && (
                <Link href="/cart" className="pdp-bag-link">
                  View your bag <ArrowRight size={15} />
                </Link>
              )}
            </div>
          ) : variants.length ? (
            <div className="pdp-purchase">
              <div className="pdp-purchase-row">
                <div className="quantity-control">
                  <button
                    type="button"
                    aria-label="Decrease quantity"
                    onClick={() => setQuantity(Math.max(1, quantity - 1))}
                    disabled={isInBag || quantity <= 1}
                  >
                    −
                  </button>
                  <span>{existingLine?.quantity ?? quantity}</span>
                  <button
                    type="button"
                    aria-label="Increase quantity"
                    onClick={() => setQuantity(Math.min(99, quantity + 1))}
                    disabled={
                      isInBag ||
                      quantity >= 99 ||
                      (!!selected && !selected.isOnRequest && quantity >= selected.stock)
                    }
                  >
                    +
                  </button>
                </div>
                <button
                  type="button"
                  className="inline-flex min-h-12 items-center justify-center gap-2 rounded-lg bg-emmac-berry px-3 text-sm font-semibold text-white transition-colors hover:bg-emmac-ink disabled:opacity-50"
                  disabled={!available || cartPending || add.isPending}
                  onClick={() =>
                    isInBag ? router.push("/checkout") : add.mutate({ destination: "checkout" })
                  }
                >
                  <Zap size={18} /> Buy now
                </button>
                <button
                  type="button"
                  className="pdp-inline-add inline-flex min-h-12 items-center justify-center gap-2 rounded-lg border border-emmac-rose bg-emmac-paper px-3 text-sm font-semibold text-emmac-rose transition-colors hover:bg-emmac-pale disabled:border-emmac-line disabled:bg-emmac-pale disabled:text-emmac-muted max-[480px]:col-span-2"
                  disabled={!available || cartPending || add.isPending || isInBag}
                  onClick={(event) =>
                    add.mutate({ destination: "bag", source: event.currentTarget })
                  }
                >
                  {isInBag ? <Check size={18} /> : <ShoppingBag size={18} />}
                  {add.isPending ? "Adding..." : isInBag ? "Added to bag" : "Add to bag"}
                </button>
              </div>
              {add.isError && (
                <p role="alert" className="form-error">
                  {add.error.message}
                </p>
              )}
              {isInBag && (
                <Link href="/cart" className="pdp-bag-link">
                  View your bag <ArrowRight size={15} />
                </Link>
              )}
            </div>
          ) : (
            <p className="notice">This product is not available yet.</p>
          )}
          <div className="pdp-utility-actions">
            <button type="button" onClick={shareProduct}>
              <Share2 size={16} /> Share this product
            </button>
            <Link href="/faq">Delivery & payment questions</Link>
            {shareFeedback && <span role="status">{shareFeedback}</span>}
          </div>
          <div className="pdp-assurance">
            <span>
              <PackageCheck size={19} /> Delivery options across Kenya
            </span>
            <span>
              <ShieldCheck size={19} /> Secure checkout
            </span>
          </div>
        </div>
      </section>

      <section className="container pdp-detail-review-grid">
        <ProductReviews
          productId={product.id}
          productName={product.name}
          initial={reviews}
          stats={reviewStats}
        />
        <div className="pdp-item-details">
          <span className="eyebrow">THE DETAILS</span>
          <h2>Get to know it.</h2>
          {descriptionHtml ? (
            <div
              className="pdp-rich-description"
              dangerouslySetInnerHTML={{ __html: descriptionHtml }}
            />
          ) : (
            <p>{product.shortDescription || "More details will be added soon."}</p>
          )}
          {specifications.length > 0 && (
            <div className="pdp-detail-specs">
              <h3>Specifications</h3>
              <dl>
                {specifications.map(({ id, key, value }) => (
                  <div key={id}>
                    <dt>{key}</dt>
                    <dd>{value}</dd>
                  </div>
                ))}
              </dl>
            </div>
          )}
          <div className="pdp-detail-delivery">
            <h3>
              <Truck size={18} /> Delivery
            </h3>
            <div>
              <strong>Nyahururu and surroundings</strong>
              <span>Free</span>
              <p>Free delivery on every order, the same day.</p>
            </div>
            <div>
              <strong>Nyeri, Nakuru, Rumuruti, Ol Kalou and Gilgil</strong>
              <span>Free over KSh 1,500</span>
              <p>KSh 200, or free on orders of KSh 1,500 or more. Arrives in 1–2 days.</p>
            </div>
            <div>
              <strong>Other areas</strong>
              <span>Orders over KSh 5,000</span>
              <p>
                Courier delivery for KSh 350 on orders of KSh 5,000 or more. Arrives in 3–5 days.
              </p>
            </div>
          </div>
        </div>
      </section>

      {related.length > 0 && (
        <section className="container pdp-related">
          <div className="home-section-heading">
            <div>
              <span className="eyebrow">Keep exploring</span>
              <h2>You may also like</h2>
            </div>
            <Link href="/shop" className="home-text-link">
              Shop all <ArrowRight size={16} />
            </Link>
          </div>
          <div className="flex gap-3 overflow-x-auto sm:gap-4 lg:grid lg:grid-cols-4 lg:overflow-visible">
            {related.map((item) => (
              <RelatedCard
                key={item.id}
                product={item}
                className="w-[70%] shrink-0 sm:w-[44%] lg:w-auto"
              />
            ))}
          </div>
        </section>
      )}

      {selected && (
        <div className="pdp-mobile-action-bar">
          <div className="pdp-mobile-action-price">
            <span role="status">{isInBag ? "In your bag" : "Price"}</span>
            <strong>{money(selected.price)}</strong>
          </div>
          {soldOut ? (
            <NotifyButton alert={alert} />
          ) : isInBag ? (
            <Link
              href="/cart"
              className="inline-flex min-h-12 min-w-34.5 items-center justify-center gap-2 rounded-lg border border-emmac-berry px-4 text-sm font-semibold text-emmac-berry"
            >
              <Check size={18} /> View bag
            </Link>
          ) : (
            <button
              type="button"
              className="inline-flex min-h-12 min-w-34.5 items-center justify-center gap-2 rounded-lg bg-emmac-berry px-4 text-sm font-semibold text-white transition-colors hover:bg-emmac-ink disabled:bg-emmac-pale disabled:text-emmac-muted"
              disabled={!available || cartPending || add.isPending}
              onClick={(event) => add.mutate({ destination: "bag", source: event.currentTarget })}
            >
              <ShoppingBag size={18} />
              {add.isPending ? "Adding..." : available ? "Add to bag" : "Unavailable"}
            </button>
          )}
          {add.isError && (
            <p className="pdp-mobile-action-error" role="alert">
              {add.error.message}
            </p>
          )}
        </div>
      )}

      <dialog
        ref={dialog}
        className="pdp-lightbox"
        onClose={(event) =>
          event.currentTarget.querySelectorAll("video").forEach((video) => video.pause())
        }
        onClick={(event) => {
          if (event.target === dialog.current) dialog.current?.close();
        }}
      >
        <button
          type="button"
          className="pdp-lightbox-close"
          onClick={() => dialog.current?.close()}
          aria-label="Close enlarged image"
        >
          ×
        </button>
        {slides.length > 0 && (
          <div className="pdp-lightbox-image">
            <ProductSlides key={selectedId} index={currentImage} onIndexChange={setCurrentImage}>
              {slides.map((item) =>
                item.kind === "video" ? (
                  <video
                    key={item.src}
                    src={item.src}
                    poster={item.poster}
                    controls
                    playsInline
                    preload="none"
                    aria-label={`${product.name} product video`}
                  />
                ) : (
                  <Image
                    key={item.src}
                    src={item.src}
                    alt={altFor(item.src)}
                    fill
                    unoptimized={!canOptimizeImage(item.src)}
                    sizes="90vw"
                  />
                ),
              )}
            </ProductSlides>
          </div>
        )}
        {slides.length > 1 && (
          <div className="pdp-lightbox-controls">
            <button type="button" onClick={() => moveImage(-1)} aria-label="Previous image">
              <ChevronLeft size={24} />
            </button>
            <span>
              {currentImage + 1} / {slides.length}
            </span>
            <button type="button" onClick={() => moveImage(1)} aria-label="Next image">
              <ChevronRight size={24} />
            </button>
          </div>
        )}
      </dialog>
    </>
  );
}
