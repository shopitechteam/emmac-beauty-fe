"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMutation, useQueryClient } from "@tanstack/react-query";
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
  Zap,
} from "lucide-react";
import { useRef, useState } from "react";
import { apiRequest } from "@/lib/client-api";
import { money } from "@/lib/site";
import type { Cart, Product, ProductCard, Variant } from "@/lib/types";
import { ProductCard as RelatedCard } from "@/components/product-card";

function variantLabel(variant: Variant) {
  return (
    variant.attributes
      ?.map((attribute) => attribute.value || attribute.name)
      .filter(Boolean)
      .join(" · ") || variant.sku
  );
}

export function ProductExperience({
  product,
  related,
}: {
  product: Product;
  related: ProductCard[];
}) {
  const router = useRouter();
  const client = useQueryClient();
  const variants = product.variants?.filter((variant) => variant.isActive) ?? [];
  const [selectedId, setSelectedId] = useState(
    [...variants]
      .filter((variant) => variant.isOnRequest || variant.stock > 0)
      .sort((a, b) => a.price - b.price)[0]?.id ??
      variants[0]?.id ??
      "",
  );
  const [quantity, setQuantity] = useState(1);
  const [currentImage, setCurrentImage] = useState(0);
  const [added, setAdded] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const selected = variants.find((variant) => variant.id === selectedId);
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
  const specifications =
    product.specifications?.flatMap((spec, index) =>
      typeof spec.key === "string" && typeof spec.value === "string"
        ? [{ id: `${index}-key`, key: spec.key, value: spec.value }]
        : Object.entries(spec).map(([key, value]) => ({ id: `${index}-${key}`, key, value })),
    ) ?? [];
  const available = !!selected && (selected.isOnRequest || selected.stock >= quantity);
  const compare =
    selected?.compareAtPrice && selected.compareAtPrice > selected.price
      ? selected.compareAtPrice
      : undefined;
  const add = useMutation({
    mutationFn: (destination: "bag" | "checkout") =>
      apiRequest<Cart>("cart/items", {
        method: "POST",
        body: JSON.stringify({ productId: product.id, variantId: selectedId, quantity }),
      }).then((cart) => ({ cart, destination })),
    onSuccess: ({ destination }) => {
      client.invalidateQueries({ queryKey: ["cart"] });
      if (destination === "checkout") router.push("/checkout");
      else {
        setAdded(true);
        window.setTimeout(() => setAdded(false), 2500);
      }
    },
  });
  const chooseVariant = (id: string) => {
    setSelectedId(id);
    setCurrentImage(0);
    setQuantity(1);
  };
  const moveImage = (direction: number) =>
    setCurrentImage((index) => (index + direction + slides.length) % slides.length);

  return (
    <>
      <section className="container pdp-layout">
        <div className="pdp-gallery">
          <div className="pdp-stage">
            {slide?.kind === "video" ? (
              <video
                key={slide.src}
                src={slide.src}
                poster={slide.poster}
                controls
                playsInline
                preload="metadata"
                aria-label={`${product.name} product video`}
              />
            ) : slide ? (
              <button
                type="button"
                onClick={() => dialog.current?.showModal()}
                aria-label="Enlarge product image"
                className="pdp-stage-open"
              >
                <Image
                  src={slide.src}
                  alt={`${product.name} by ${product.brand}`}
                  fill
                  unoptimized
                  priority
                  sizes="(max-width: 800px) 100vw, 56vw"
                />
                <span>
                  <Maximize2 size={16} /> View larger
                </span>
              </button>
            ) : (
              <div className="detail-placeholder">
                emmac<span>.</span>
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
            <div className="pdp-thumbnails" aria-label="Product images">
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
                    <Image src={item.poster} alt="" fill unoptimized sizes="80px" />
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
          <span className="eyebrow">{product.brand}</span>
          <h1>{product.name}</h1>
          {product.shortDescription && <p className="pdp-summary">{product.shortDescription}</p>}
          <div className="pdp-price-box">
            <div className="pdp-price-line">
              <strong>{money(selected?.price ?? product.minPrice)}</strong>
              {compare && <s>{money(compare)}</s>}
            </div>
            <span className="pdp-stock">
              {selected?.isOnRequest
                ? "Available to order"
                : selected && selected.stock > 0
                  ? selected.stock <= 5
                    ? `Only ${selected.stock} left`
                    : "In stock"
                  : "Currently unavailable"}
            </span>
          </div>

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
                      disabled={!variant.isOnRequest && variant.stock <= 0}
                    >
                      <strong>{variantLabel(variant)}</strong>
                      <span>{money(variant.price)}</span>
                    </button>
                  ))}
                </div>
              ) : (
                <select value={selectedId} onChange={(event) => chooseVariant(event.target.value)}>
                  {variants.map((variant) => (
                    <option
                      key={variant.id}
                      value={variant.id}
                      disabled={!variant.isOnRequest && variant.stock <= 0}
                    >
                      {variantLabel(variant)} · {money(variant.price)}
                    </option>
                  ))}
                </select>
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
          {selected?.isOnRequest && (
            <p className="pdp-request-note">
              This item is ordered on request. Delivery timing will be confirmed at checkout.
            </p>
          )}
          {variants.length ? (
            <div className="pdp-purchase">
              <div className="pdp-purchase-row">
                <div className="quantity-control">
                  <button
                    type="button"
                    aria-label="Decrease quantity"
                    onClick={() => setQuantity(Math.max(1, quantity - 1))}
                    disabled={quantity <= 1}
                  >
                    −
                  </button>
                  <span>{quantity}</span>
                  <button
                    type="button"
                    aria-label="Increase quantity"
                    onClick={() => setQuantity(Math.min(99, quantity + 1))}
                    disabled={quantity >= 99}
                  >
                    +
                  </button>
                </div>
                <button
                  type="button"
                  className="button button-dark"
                  disabled={!available || add.isPending}
                  onClick={() => add.mutate("checkout")}
                >
                  <Zap size={18} /> Buy now
                </button>
                <button
                  type="button"
                  className="button button-outline"
                  disabled={!available || add.isPending}
                  onClick={() => add.mutate("bag")}
                >
                  {added ? <Check size={18} /> : <ShoppingBag size={18} />}
                  {add.isPending ? "Adding..." : added ? "Added to bag" : "Add to bag"}
                </button>
              </div>
              {add.isError && (
                <p role="alert" className="form-error">
                  {add.error.message}
                </p>
              )}
              {added && (
                <Link href="/cart" className="pdp-bag-link">
                  View your bag <ArrowRight size={15} />
                </Link>
              )}
            </div>
          ) : (
            <p className="notice">This product is not available yet.</p>
          )}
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

      <section className="container pdp-below">
        <div className="pdp-description">
          <span className="eyebrow">Item details</span>
          <h2>Get to know it.</h2>
          <p>{product.description || product.shortDescription}</p>
        </div>
        <div className="pdp-specifications">
          <h2>Specifications</h2>
          {specifications.length ? (
            <dl>
              {specifications.map(({ id, key, value }) => (
                <div key={id}>
                  <dt>{key}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
          ) : (
            <p>More details will be added soon.</p>
          )}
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
          <div className="pdp-related-grid">
            {related.map((item) => (
              <RelatedCard key={item.id} product={item} />
            ))}
          </div>
        </section>
      )}

      <dialog
        ref={dialog}
        className="pdp-lightbox"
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
        {slide && (
          <div className="pdp-lightbox-image">
            {slide.kind === "video" ? (
              <video
                key={slide.src}
                src={slide.src}
                poster={slide.poster}
                controls
                playsInline
                preload="metadata"
                aria-label={`${product.name} product video`}
              />
            ) : (
              <Image
                src={slide.src}
                alt={`${product.name} by ${product.brand}`}
                fill
                unoptimized
                sizes="90vw"
              />
            )}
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
