"use client";

import Link from "next/link";
import Image from "next/image";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  ArrowRight,
  PackageCheck,
  ShieldCheck,
  ShoppingBag,
  Trash2,
  Truck,
} from "lucide-react";
import { apiRequest } from "@/lib/client-api";
import { money } from "@/lib/site";
import { cartQuantity } from "@/lib/cart";
import type { Cart, CartLine } from "@/lib/types";

/** Says what stops a bag line from checking out, and how to fix it. */
function lineIssue(line: CartLine) {
  if (line.issues.includes("product_unavailable") || line.issues.includes("variant_unavailable"))
    return "This item is no longer available. Remove it to check out.";
  if (line.issues.includes("out_of_stock")) return "Sold out. Remove it to check out.";
  if (line.issues.includes("insufficient_stock"))
    return `Only ${line.availableStock} left. Lower the quantity to check out.`;
  return "Please update or remove this item before checkout.";
}

export default function CartPage() {
  const client = useQueryClient();
  const {
    data: cart,
    isPending,
    isError,
    refetch,
  } = useQuery({ queryKey: ["cart"], queryFn: () => apiRequest<Cart>("cart") });
  const update = useMutation({
    mutationFn: ({ id, quantity }: { id: string; quantity: number }) =>
      apiRequest<Cart>(`cart/items/${id}`, { method: "PATCH", body: JSON.stringify({ quantity }) }),
    onSuccess: (next) => client.setQueryData(["cart"], next),
  });
  const remove = useMutation({
    mutationFn: (id: string) => apiRequest<Cart>(`cart/items/${id}`, { method: "DELETE" }),
    onSuccess: (next) => client.setQueryData(["cart"], next),
  });
  // Nyahururu delivery is always free; this is what the nearby towns need.
  const amountToFree =
    cart?.totals.amountToFreeDelivery ?? Math.max(0, 1500 - (cart?.totals.subtotal ?? 0));
  const items = cartQuantity(cart);
  return (
    <div className="container flow-page cart-page">
      <Link href="/shop" className="flow-back">
        <ArrowLeft size={17} /> Continue shopping
      </Link>
      <div className="flow-page-heading">
        <div>
          <span className="eyebrow">Your edit</span>
          <h1>Your bag</h1>
        </div>
        {items > 0 && (
          <span>
            {items} {items === 1 ? "item" : "items"}
          </span>
        )}
      </div>
      {isPending ? (
        <p className="loading-line">Opening your bag...</p>
      ) : isError ? (
        <div className="empty-state">
          <h2>We could not load your bag.</h2>
          <p>Please try again in a moment.</p>
          <button type="button" className="button button-dark" onClick={() => refetch()}>
            Try again
          </button>
        </div>
      ) : !cart?.lines.length ? (
        <div className="empty-state">
          <ShoppingBag size={36} />
          <h2>Your bag is waiting for something lovely.</h2>
          <p>Take a look around and find your next favourite.</p>
          <Link className="button button-dark" href="/shop">
            Explore the collection <ArrowRight size={17} />
          </Link>
        </div>
      ) : (
        <>
          <div className="cart-delivery-progress">
            <Truck size={19} />
            <span>
              {amountToFree > 0
                ? `Free delivery in Nyahururu. Add ${money(amountToFree)} more for free delivery to Nyeri, Nakuru, Rumuruti, Ol Kalou and Gilgil`
                : "Free delivery in Nyahururu, Nyeri, Nakuru, Rumuruti, Ol Kalou and Gilgil"}
            </span>
            <div className="cart-progress-track">
              <span style={{ width: `${Math.min(100, (cart.totals.subtotal / 1500) * 100)}%` }} />
            </div>
          </div>
          <div className="flow-grid">
            <div className="flow-items">
              {cart.lines.map((line) => (
                <article className="flow-cart-item" key={line.id}>
                  <Link href={`/products/${line.slug}`} className="flow-cart-image">
                    {line.imageUrl ? (
                      <Image src={line.imageUrl} alt={line.name} fill unoptimized sizes="120px" />
                    ) : (
                      <span>emmac.</span>
                    )}
                  </Link>
                  <div className="flow-cart-copy">
                    <span className="eyebrow">{line.brand}</span>
                    <Link href={`/products/${line.slug}`}>
                      <h2>{line.name}</h2>
                    </Link>
                    {line.attributes?.length ? (
                      <p>
                        {line.attributes
                          .map((attribute) => attribute.value)
                          .filter(Boolean)
                          .join(" · ")}
                      </p>
                    ) : null}
                    {line.issues?.length ? (
                      <p className="form-error">{lineIssue(line)}</p>
                    ) : !line.isOnRequest && line.availableStock <= 5 ? (
                      <p className="flow-cart-stock">Only {line.availableStock} left</p>
                    ) : null}
                    <div className="flow-cart-actions">
                      <div className="quantity-control">
                        <button
                          type="button"
                          aria-label={`Remove one ${line.name}`}
                          disabled={line.quantity <= 1 || update.isPending}
                          onClick={() =>
                            update.mutate({ id: line.id, quantity: line.quantity - 1 })
                          }
                        >
                          −
                        </button>
                        <span>{line.quantity}</span>
                        <button
                          type="button"
                          aria-label={`Add one ${line.name}`}
                          disabled={
                            line.quantity >= 99 ||
                            update.isPending ||
                            (!line.isOnRequest && line.quantity >= line.availableStock)
                          }
                          onClick={() =>
                            update.mutate({ id: line.id, quantity: line.quantity + 1 })
                          }
                        >
                          +
                        </button>
                      </div>
                      <button
                        type="button"
                        className="flow-remove"
                        onClick={() => remove.mutate(line.id)}
                        disabled={remove.isPending}
                      >
                        <Trash2 size={16} /> Remove
                      </button>
                    </div>
                  </div>
                  <strong className="flow-cart-price">{money(line.lineTotal)}</strong>
                </article>
              ))}
              {(update.isError || remove.isError) && (
                <p role="alert" className="form-error">
                  {update.error?.message || remove.error?.message}
                </p>
              )}
            </div>
            <aside className="flow-summary">
              <h2>Order summary</h2>
              <div>
                <span>
                  Subtotal ({items} {items === 1 ? "item" : "items"})
                </span>
                <strong>{money(cart.totals.subtotal)}</strong>
              </div>
              <div>
                <span>Delivery</span>
                <span>Choose at checkout</span>
              </div>
              <div className="flow-summary-total">
                <strong>Subtotal</strong>
                <strong>{money(cart.totals.subtotal)}</strong>
              </div>
              {cart.isCheckoutable ? (
                <Link href="/checkout" className="button button-dark full-width">
                  Proceed to checkout <ArrowRight size={17} />
                </Link>
              ) : (
                <button type="button" disabled className="button button-dark full-width">
                  Update your bag to continue
                </button>
              )}
              <p>Delivery options and your final total appear at checkout.</p>
              <div className="flow-summary-trust">
                <span>
                  <ShieldCheck size={17} /> Secure checkout
                </span>
                <span>
                  <PackageCheck size={17} /> Delivery across Kenya
                </span>
              </div>
            </aside>
          </div>
          <div className="flow-mobile-cta">
            <div>
              <small>Subtotal</small>
              <strong>{money(cart.totals.subtotal)}</strong>
            </div>
            {cart.isCheckoutable ? (
              <Link href="/checkout" className="button button-dark">
                Checkout <ArrowRight size={16} />
              </Link>
            ) : (
              <button type="button" className="button button-dark" disabled>
                Update bag
              </button>
            )}
          </div>
        </>
      )}
    </div>
  );
}
