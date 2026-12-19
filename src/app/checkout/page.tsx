"use client";
import Link from "next/link";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { LockKeyhole } from "lucide-react";
import { apiRequest, getSession, ApiError } from "@/lib/client-api";
import { money } from "@/lib/site";
import type { Cart, DeliveryOption, Order } from "@/lib/types";
export default function CheckoutPage() {
  const router = useRouter();
  const { data: cart } = useQuery({ queryKey: ["cart"], queryFn: () => apiRequest<Cart>("cart") });
  const { data: me, isPending: checkingAccount } = useQuery({
    queryKey: ["me"],
    queryFn: () => getSession<{ id: string; email: string }>(),
    retry: false,
  });
  const { data: delivery } = useQuery({
    queryKey: ["delivery-options"],
    queryFn: () => apiRequest<{ options: DeliveryOption[] }>("delivery-options"),
  });
  const [option, setOption] = useState("pickup");
  const [method, setMethod] = useState<"mpesa" | "cod">("mpesa");
  const [address, setAddress] = useState({
    firstName: "",
    lastName: "",
    phone: "",
    addressLine: "",
    town: "",
    county: "Nairobi",
  });
  const [mpesaPhone, setMpesaPhone] = useState("");
  const selected = delivery?.options.find((o) => o.id === option);
  const checkout = useMutation({
    mutationFn: async () => {
      let key = sessionStorage.getItem("emmac_checkout_key");
      if (!key) {
        key = crypto.randomUUID();
        sessionStorage.setItem("emmac_checkout_key", key);
      }
      return apiRequest<{ order: Order }>("orders", {
        method: "POST",
        headers: { "Idempotency-Key": key },
        body: JSON.stringify({
          deliveryOptionId: option,
          address,
          paymentMethod: method,
          mpesaPhone: method === "mpesa" ? mpesaPhone : undefined,
        }),
      });
    },
    onSuccess: (data) => {
      sessionStorage.removeItem("emmac_checkout_key");
      router.push(`/orders/${data.order.reference}`);
    },
  });
  return (
    <>
      <div className="page-intro">
        <div className="container">
          <span className="eyebrow">The final touch</span>
          <h1>
            Make it <em>yours.</em>
          </h1>
          <p>A secure and simple checkout.</p>
        </div>
      </div>
      <section className="section container">
        {checkingAccount ? (
          <p>Preparing checkout...</p>
        ) : !me ? (
          <div className="empty-state">
            <h2>Sign in to finish your order.</h2>
            <p>Your bag will be here when you return.</p>
            <Link href="/account" className="button button-dark">
              Sign in or create account
            </Link>
          </div>
        ) : !cart?.lines?.length ? (
          <div className="empty-state">
            <h2>Your bag is empty.</h2>
            <Link href="/shop" className="button button-dark">
              Shop the collection
            </Link>
          </div>
        ) : (
          <div className="checkout-layout">
            <form
              className="checkout-form"
              onSubmit={(e) => {
                e.preventDefault();
                checkout.mutate();
              }}
            >
              <div className="checkout-panel">
                <span className="eyebrow">01 / Where to?</span>
                <h2>Delivery details</h2>
                <div className="two-fields">
                  <label>
                    First name
                    <input
                      required
                      autoComplete="given-name"
                      value={address.firstName}
                      onChange={(e) => setAddress({ ...address, firstName: e.target.value })}
                    />
                  </label>
                  <label>
                    Last name
                    <input
                      required
                      autoComplete="family-name"
                      value={address.lastName}
                      onChange={(e) => setAddress({ ...address, lastName: e.target.value })}
                    />
                  </label>
                </div>
                <label>
                  Phone number
                  <input
                    required
                    type="tel"
                    inputMode="tel"
                    placeholder="0712 345 678"
                    value={address.phone}
                    onChange={(e) => setAddress({ ...address, phone: e.target.value })}
                  />
                </label>
                <label>
                  Address line
                  <input
                    required
                    autoComplete="street-address"
                    value={address.addressLine}
                    onChange={(e) => setAddress({ ...address, addressLine: e.target.value })}
                  />
                </label>
                <div className="two-fields">
                  <label>
                    Town
                    <input
                      required
                      value={address.town}
                      onChange={(e) => setAddress({ ...address, town: e.target.value })}
                    />
                  </label>
                  <label>
                    County
                    <input
                      required
                      value={address.county}
                      onChange={(e) => setAddress({ ...address, county: e.target.value })}
                    />
                  </label>
                </div>
              </div>
              <div className="checkout-panel">
                <span className="eyebrow">02 / Delivery</span>
                <h2>Choose your delivery</h2>
                <div className="radio-list">
                  {delivery?.options.map((item) => (
                    <label key={item.id} className="radio-card">
                      <input
                        type="radio"
                        name="delivery"
                        checked={option === item.id}
                        onChange={() => setOption(item.id)}
                      />
                      <span>
                        <strong>{item.label}</strong>
                        <small>{item.description}</small>
                      </span>
                      <strong>{item.price ? money(item.price) : "Free"}</strong>
                    </label>
                  ))}
                </div>
              </div>
              <div className="checkout-panel">
                <span className="eyebrow">03 / Payment</span>
                <h2>How would you like to pay?</h2>
                <div className="radio-list">
                  <label className="radio-card">
                    <input
                      type="radio"
                      name="payment"
                      checked={method === "mpesa"}
                      onChange={() => setMethod("mpesa")}
                    />
                    <span>
                      <strong>M-Pesa</strong>
                      <small>Receive a secure prompt on your phone</small>
                    </span>
                  </label>
                  <label className="radio-card">
                    <input
                      type="radio"
                      name="payment"
                      checked={method === "cod"}
                      onChange={() => setMethod("cod")}
                    />
                    <span>
                      <strong>Cash on delivery</strong>
                      <small>Pay when your order arrives</small>
                    </span>
                  </label>
                </div>
                {method === "mpesa" && (
                  <label>
                    M-Pesa phone number
                    <input
                      required
                      type="tel"
                      inputMode="tel"
                      placeholder="0712 345 678"
                      value={mpesaPhone}
                      onChange={(e) => setMpesaPhone(e.target.value)}
                    />
                  </label>
                )}
              </div>
              {checkout.isError && (
                <p role="alert" className="form-error">
                  {checkout.error instanceof ApiError && checkout.error.status === 503
                    ? "M-Pesa is not available yet. Please choose cash on delivery or try again later."
                    : checkout.error.message}
                </p>
              )}
              <button
                className="button button-dark full-width"
                disabled={checkout.isPending || !cart.isCheckoutable}
              >
                <LockKeyhole size={18} />
                {checkout.isPending ? "Placing your order..." : "Place order securely"}
              </button>
            </form>
            <aside className="order-summary">
              <span className="eyebrow">Your beauty edit</span>
              <h2>Order summary</h2>
              {cart.lines.map((item) => (
                <div key={item.id}>
                  <span>
                    {item.name} × {item.quantity}
                  </span>
                  <span>{money(item.lineTotal)}</span>
                </div>
              ))}
              <div>
                <span>Delivery</span>
                <span>{selected ? money(selected.price) : "At checkout"}</span>
              </div>
              <div className="summary-total">
                <strong>Total</strong>
                <strong>{money(cart.totals.subtotal + (selected?.price || 0))}</strong>
              </div>
              <p>Prices shown in Kenyan shillings.</p>
            </aside>
          </div>
        )}
      </section>
    </>
  );
}
