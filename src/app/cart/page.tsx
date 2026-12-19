"use client";
import Link from "next/link";
import Image from "next/image";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowRight, ShoppingBag, Trash2 } from "lucide-react";
import { apiRequest } from "@/lib/client-api";
import { money } from "@/lib/site";
import type { Cart } from "@/lib/types";
export default function CartPage() {
  const client = useQueryClient();
  const {
    data: cart,
    isPending,
    isError,
  } = useQuery({ queryKey: ["cart"], queryFn: () => apiRequest<Cart>("cart") });
  const update = useMutation({
    mutationFn: ({ id, quantity }: { id: string; quantity: number }) =>
      apiRequest<Cart>(`cart/items/${id}`, { method: "PATCH", body: JSON.stringify({ quantity }) }),
    onSuccess: () => client.invalidateQueries({ queryKey: ["cart"] }),
  });
  const remove = useMutation({
    mutationFn: (id: string) => apiRequest<Cart>(`cart/items/${id}`, { method: "DELETE" }),
    onSuccess: () => client.invalidateQueries({ queryKey: ["cart"] }),
  });
  return (
    <>
      <div className="page-intro">
        <div className="container">
          <span className="eyebrow">Your edit</span>
          <h1>
            Your beauty <em>bag.</em>
          </h1>
          <p>A few lovely things, all in one place.</p>
        </div>
      </div>
      <section className="section container">
        {isPending ? (
          <div className="loading-line">Opening your bag...</div>
        ) : isError ? (
          <div className="empty-state">
            <h2>We could not load your bag.</h2>
            <p>Please try again in a moment.</p>
          </div>
        ) : !cart?.lines?.length ? (
          <div className="empty-state">
            <ShoppingBag size={36} />
            <h2>Your bag is waiting for something lovely.</h2>
            <p>Take a look around and find your next favourite.</p>
            <Link className="button button-dark" href="/shop">
              Explore the collection <ArrowRight size={17} />
            </Link>
          </div>
        ) : (
          <div className="cart-layout">
            <div className="cart-items">
              {cart.lines.map((line) => (
                <div className="cart-line" key={line.id}>
                  <Link href={`/products/${line.slug}`} className="cart-image">
                    {line.imageUrl ? (
                      <Image src={line.imageUrl} alt={line.name} fill unoptimized sizes="120px" />
                    ) : (
                      <span>emmac.</span>
                    )}
                  </Link>
                  <div className="cart-line-info">
                    <span className="eyebrow">{line.brand}</span>
                    <Link href={`/products/${line.slug}`}>
                      <h2>{line.name}</h2>
                    </Link>
                    <p>
                      {line.attributes
                        ?.map((a) => a.value)
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                    {line.issues?.length ? (
                      <p className="form-error">This item needs your attention before checkout.</p>
                    ) : null}
                    <div className="cart-line-bottom">
                      <div className="quantity-control">
                        <button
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
                          aria-label={`Add one ${line.name}`}
                          disabled={line.quantity >= 99 || update.isPending}
                          onClick={() =>
                            update.mutate({ id: line.id, quantity: line.quantity + 1 })
                          }
                        >
                          +
                        </button>
                      </div>
                      <button
                        className="remove-button"
                        aria-label={`Remove ${line.name}`}
                        onClick={() => remove.mutate(line.id)}
                      >
                        <Trash2 size={17} />
                      </button>
                    </div>
                  </div>
                  <strong>{money(line.lineTotal)}</strong>
                </div>
              ))}
            </div>
            <aside className="order-summary">
              <span className="eyebrow">Almost yours</span>
              <h2>Order summary</h2>
              <div>
                <span>Subtotal</span>
                <span>{money(cart.totals.subtotal)}</span>
              </div>
              <div>
                <span>Delivery</span>
                <span>Calculated at checkout</span>
              </div>
              <div className="summary-total">
                <strong>Estimated total</strong>
                <strong>{money(cart.totals.subtotal)}</strong>
              </div>
              <Link
                href="/checkout"
                className={`button button-dark full-width ${!cart.isCheckoutable ? "disabled" : ""}`}
              >
                Continue to checkout <ArrowRight size={17} />
              </Link>
              <p>Secure checkout · M-Pesa or cash on delivery</p>
            </aside>
          </div>
        )}
      </section>
    </>
  );
}
