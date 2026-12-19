"use client";

import Link from "next/link";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  LockKeyhole,
  MapPin,
  PackageCheck,
  Smartphone,
  Truck,
} from "lucide-react";
import { apiRequest, getSession, ApiError } from "@/lib/client-api";
import { money } from "@/lib/site";
import type { Cart, DeliveryOption, Order } from "@/lib/types";

type Step = "delivery" | "payment" | "review";
const steps: { id: Step; label: string }[] = [
  { id: "delivery", label: "Delivery" },
  { id: "payment", label: "Payment" },
  { id: "review", label: "Review" },
];

export default function CheckoutPage() {
  const router = useRouter();
  const form = useRef<HTMLFormElement>(null);
  const [step, setStep] = useState<Step>("delivery");
  const {
    data: cart,
    isPending: cartPending,
    isError: cartError,
  } = useQuery({ queryKey: ["cart"], queryFn: () => apiRequest<Cart>("cart") });
  const { data: me, isPending: checkingAccount } = useQuery({
    queryKey: ["me"],
    queryFn: () => getSession<{ id: string; email: string }>(),
    retry: false,
  });
  const {
    data: delivery,
    isPending: deliveryPending,
    isError: deliveryError,
  } = useQuery({
    queryKey: ["delivery-options"],
    queryFn: () => apiRequest<{ options: DeliveryOption[] }>("delivery-options"),
  });
  const [option, setOption] = useState("");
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
  const isNairobi = ["nairobi", "nairobi city"].includes(address.county.trim().toLowerCase());
  const options =
    delivery?.options.filter((item) => isNairobi || !item.id.startsWith("nairobi-")) ?? [];
  const optionId =
    options.find((item) => item.id === option)?.id ||
    options.find((item) => item.id === cart?.deliveryOptionId)?.id ||
    options[0]?.id ||
    "";
  const selected = options.find((item) => item.id === optionId);
  const deliveryFee = selected ? ((cart?.totals.subtotal ?? 0) >= 1500 ? 0 : selected.price) : 0;
  const grandTotal = (cart?.totals.subtotal ?? 0) + deliveryFee;
  const currentIndex = steps.findIndex((item) => item.id === step);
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
          deliveryOptionId: optionId,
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
  const next = () => {
    if (!form.current?.reportValidity()) return;
    if (step === "delivery" && selected) setStep("payment");
    else if (step === "payment") setStep("review");
  };
  const back = () => {
    if (step === "review") setStep("payment");
    else if (step === "payment") setStep("delivery");
    else router.push("/cart");
  };
  return (
    <div className="container flow-page checkout-page">
      <button type="button" onClick={back} className="flow-back">
        <ArrowLeft size={17} /> {step === "delivery" ? "Back to bag" : "Previous step"}
      </button>
      <div className="flow-page-heading">
        <div>
          <span className="eyebrow">The final touch</span>
          <h1>Checkout</h1>
        </div>
        <span className="checkout-secure">
          <LockKeyhole size={16} /> Secure checkout
        </span>
      </div>
      {checkingAccount || cartPending || deliveryPending ? (
        <p className="loading-line">Preparing your checkout...</p>
      ) : !me ? (
        <div className="empty-state">
          <h2>Sign in to finish your order.</h2>
          <p>Your bag will be here when you return.</p>
          <Link href="/account?next=/checkout" className="button button-dark">
            Sign in or create account
          </Link>
        </div>
      ) : cartError || deliveryError ? (
        <div className="empty-state">
          <h2>Checkout is unavailable just now.</h2>
          <p>Please try again in a moment.</p>
          <Link href="/cart" className="button button-dark">
            Return to bag
          </Link>
        </div>
      ) : !cart?.lines.length ? (
        <div className="empty-state">
          <h2>Your bag is empty.</h2>
          <Link href="/shop" className="button button-dark">
            Shop the collection
          </Link>
        </div>
      ) : !cart.isCheckoutable ? (
        <div className="empty-state">
          <h2>Your bag needs attention.</h2>
          <p>Update any unavailable items before checkout.</p>
          <Link href="/cart" className="button button-dark">
            Review your bag
          </Link>
        </div>
      ) : (
        <>
          <div className="checkout-steps" aria-label="Checkout progress">
            {steps.map((item, index) => (
              <div
                key={item.id}
                className={
                  index === currentIndex ? "is-current" : index < currentIndex ? "is-done" : ""
                }
              >
                <span>{index < currentIndex ? <Check size={16} /> : index + 1}</span>
                <strong>{item.label}</strong>
              </div>
            ))}
          </div>
          <div className="flow-grid">
            <form
              ref={form}
              className="checkout-form"
              onSubmit={(event) => {
                event.preventDefault();
                if (step === "review") checkout.mutate();
              }}
            >
              {step === "delivery" && (
                <>
                  <section className="flow-panel">
                    <h2>
                      <MapPin size={22} /> Contact details
                    </h2>
                    <div className="two-fields">
                      <label>
                        First name
                        <input
                          required
                          autoComplete="given-name"
                          placeholder="e.g. Amina"
                          value={address.firstName}
                          onChange={(event) =>
                            setAddress({ ...address, firstName: event.target.value })
                          }
                        />
                      </label>
                      <label>
                        Last name
                        <input
                          required
                          autoComplete="family-name"
                          placeholder="e.g. Kariuki"
                          value={address.lastName}
                          onChange={(event) =>
                            setAddress({ ...address, lastName: event.target.value })
                          }
                        />
                      </label>
                    </div>
                    <label>
                      Phone number
                      <input
                        required
                        type="tel"
                        inputMode="tel"
                        autoComplete="tel"
                        pattern="([+]254|254|0)[17][0-9]{8}"
                        title="Enter a Kenyan mobile number such as 0712345678"
                        placeholder="0712345678"
                        value={address.phone}
                        onChange={(event) => setAddress({ ...address, phone: event.target.value })}
                      />
                    </label>
                  </section>
                  <section className="flow-panel">
                    <h2>
                      <Truck size={22} /> Delivery address
                    </h2>
                    <label>
                      Street address or estate
                      <input
                        required
                        autoComplete="street-address"
                        placeholder="e.g. Lavington, Nairobi West"
                        value={address.addressLine}
                        onChange={(event) =>
                          setAddress({ ...address, addressLine: event.target.value })
                        }
                      />
                    </label>
                    <div className="two-fields">
                      <label>
                        Town or area
                        <input
                          required
                          autoComplete="address-level2"
                          value={address.town}
                          onChange={(event) => setAddress({ ...address, town: event.target.value })}
                        />
                      </label>
                      <label>
                        County
                        <input
                          required
                          autoComplete="address-level1"
                          value={address.county}
                          onChange={(event) =>
                            setAddress({ ...address, county: event.target.value })
                          }
                        />
                      </label>
                    </div>
                  </section>
                  <section className="flow-panel">
                    <h2>
                      <PackageCheck size={22} /> Delivery method
                    </h2>
                    <div className="flow-option-list">
                      {options.map((item) => (
                        <label className="flow-option" key={item.id}>
                          <input
                            type="radio"
                            name="delivery"
                            checked={optionId === item.id}
                            onChange={() => setOption(item.id)}
                          />
                          <span>
                            <strong>{item.label}</strong>
                            <small>
                              {item.description} · {item.eta}
                            </small>
                          </span>
                          <b>
                            {(cart.totals.subtotal ?? 0) >= 1500 || item.price === 0
                              ? "Free"
                              : money(item.price)}
                          </b>
                        </label>
                      ))}
                    </div>
                  </section>
                </>
              )}
              {step === "payment" && (
                <section className="flow-panel">
                  <h2>
                    <Smartphone size={22} /> Choose payment method
                  </h2>
                  <div className="flow-payment-options">
                    <label className="flow-payment-card">
                      <input
                        type="radio"
                        name="payment"
                        checked={method === "mpesa"}
                        onChange={() => {
                          setMethod("mpesa");
                          checkout.reset();
                        }}
                      />
                      <span>
                        <strong>M-Pesa</strong>
                        <small>Get an STK prompt on your phone</small>
                      </span>
                    </label>
                    <label className="flow-payment-card">
                      <input
                        type="radio"
                        name="payment"
                        checked={method === "cod"}
                        onChange={() => {
                          setMethod("cod");
                          checkout.reset();
                        }}
                      />
                      <span>
                        <strong>Cash on delivery</strong>
                        <small>Pay when your order arrives</small>
                      </span>
                    </label>
                  </div>
                  {method === "mpesa" && (
                    <div className="flow-mpesa">
                      <strong>Lipa na M-Pesa</strong>
                      <p>
                        Enter the number that should receive the payment prompt for{" "}
                        {money(grandTotal)}.
                      </p>
                      <label>
                        M-Pesa phone number
                        <input
                          required
                          type="tel"
                          inputMode="tel"
                          pattern="([+]254|254|0)[17][0-9]{8}"
                          title="Enter a Kenyan mobile number such as 0712345678"
                          placeholder="0712345678"
                          value={mpesaPhone}
                          onChange={(event) => setMpesaPhone(event.target.value)}
                        />
                      </label>
                      <small>Confirm the amount and enter your PIN on your phone to pay.</small>
                    </div>
                  )}
                </section>
              )}
              {step === "review" && (
                <>
                  <section className="flow-panel">
                    <div className="flow-review-heading">
                      <h2>Delivery details</h2>
                      <button type="button" onClick={() => setStep("delivery")}>
                        Edit
                      </button>
                    </div>
                    <p>
                      {address.firstName} {address.lastName} · {address.phone}
                    </p>
                    <p>
                      {address.addressLine}, {address.town}, {address.county}
                    </p>
                    <p>
                      {selected?.label} · {selected?.eta}
                    </p>
                  </section>
                  <section className="flow-panel">
                    <div className="flow-review-heading">
                      <h2>Payment</h2>
                      <button type="button" onClick={() => setStep("payment")}>
                        Edit
                      </button>
                    </div>
                    <p>{method === "mpesa" ? `M-Pesa · ${mpesaPhone}` : "Cash on delivery"}</p>
                  </section>
                  <section className="flow-panel">
                    <h2>Items in your order</h2>
                    {cart.lines.map((item) => (
                      <div className="flow-review-item" key={item.id}>
                        <span>
                          {item.name} × {item.quantity}
                        </span>
                        <strong>{money(item.lineTotal)}</strong>
                      </div>
                    ))}
                  </section>
                </>
              )}
              {checkout.isError && (
                <p role="alert" className="form-error">
                  {checkout.error instanceof ApiError && checkout.error.status === 503
                    ? "M-Pesa is unavailable right now. Choose cash on delivery or try again later."
                    : checkout.error.message}
                </p>
              )}
              {step === "review" ? (
                <button
                  type="submit"
                  className="button button-dark full-width"
                  disabled={checkout.isPending}
                >
                  <LockKeyhole size={18} />{" "}
                  {checkout.isPending
                    ? "Placing your order..."
                    : `Place order · ${money(grandTotal)}`}
                </button>
              ) : (
                <button type="button" className="button button-dark full-width" onClick={next}>
                  Continue to {step === "delivery" ? "payment" : "review"} <ArrowRight size={18} />
                </button>
              )}
            </form>
            <aside className="flow-summary">
              <h2>Order summary</h2>
              {cart.lines.map((item) => (
                <div key={item.id}>
                  <span>
                    {item.name} × {item.quantity}
                  </span>
                  <strong>{money(item.lineTotal)}</strong>
                </div>
              ))}
              <div>
                <span>Subtotal</span>
                <strong>{money(cart.totals.subtotal)}</strong>
              </div>
              <div>
                <span>Delivery</span>
                <strong>
                  {selected ? (deliveryFee ? money(deliveryFee) : "Free") : "Choose a method"}
                </strong>
              </div>
              <div className="flow-summary-total">
                <strong>Total</strong>
                <strong>{money(grandTotal)}</strong>
              </div>
              <p>Prices shown in Kenyan shillings. Your order is placed after review.</p>
            </aside>
          </div>
        </>
      )}
    </div>
  );
}
