"use client";

import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Check, LockKeyhole, PackageCheck, Smartphone } from "lucide-react";
import {
  AddressForm,
  MAX_ADDRESSES,
  SavedAddressPicker,
  type AddressDraft,
} from "@/components/checkout-address";
import { MobileAppBar } from "@/components/mobile-app-bar";
import { Skeleton } from "@/components/ui/skeleton";
import { apiRequest, getSession, ApiError } from "@/lib/client-api";
import { returnTo } from "@/lib/history";
import { sampleAddresses, sampleCart, sampleDelivery } from "@/lib/samples";
import { money } from "@/lib/site";
import type { AccountUser, Cart, DeliveryOption, Order, SavedAddress } from "@/lib/types";

type Step = "delivery" | "payment" | "review";
const steps: { id: Step; label: string }[] = [
  { id: "delivery", label: "Delivery" },
  { id: "payment", label: "Payment" },
  { id: "review", label: "Review" },
];

export default function CheckoutPage() {
  const client = useQueryClient();
  const router = useRouter();
  const form = useRef<HTMLFormElement>(null);
  const progress = useRef<HTMLDivElement>(null);
  const [step, setStep] = useState<Step>("delivery");
  const previousStep = useRef(step);
  useEffect(() => {
    if (previousStep.current === step) return;
    previousStep.current = step;
    if (!window.matchMedia("(max-width: 760px)").matches) return;
    progress.current?.focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [step]);
  const {
    data: savedCart,
    isPending: cartPending,
    isError: cartError,
  } = useQuery({ queryKey: ["cart"], queryFn: () => apiRequest<Cart>("cart") });
  const { data: me, isPending: checkingAccount } = useQuery({
    queryKey: ["me"],
    queryFn: () => getSession<AccountUser>(),
    retry: false,
  });
  const {
    data: deliveryData,
    isPending: deliveryPending,
    isError: deliveryError,
  } = useQuery({
    queryKey: ["delivery-options"],
    queryFn: () => apiRequest<{ options: DeliveryOption[] }>("delivery-options"),
  });
  const { data: addressBook = [], isLoading: addressesLoading } = useQuery({
    queryKey: ["addresses"],
    queryFn: () => apiRequest<SavedAddress[]>("auth/addresses"),
    enabled: Boolean(me?.id),
  });
  const loading = checkingAccount || cartPending || deliveryPending || addressesLoading;
  const cart = loading ? sampleCart : savedCart;
  const delivery = loading ? { options: sampleDelivery } : deliveryData;
  const savedAddresses = loading ? sampleAddresses.slice(0, 1) : addressBook;
  const [selectedAddressId, setSelectedAddressId] = useState<string | null>(null);
  const [option, setOption] = useState("");
  const [chosenMethod, setMethod] = useState<"mpesa" | "cod">("mpesa");
  // The address form: "new", the id of the saved address being edited, or closed.
  const [editing, setEditing] = useState<string | null>(null);
  const [typed, setTyped] = useState<AddressDraft | null>(null);
  const [mpesaPhone, setMpesaPhone] = useState<string | null>(null);
  const selectedSaved =
    savedAddresses.find((item) => item.id === selectedAddressId) ||
    savedAddresses.find((item) => item.isDefault) ||
    savedAddresses[0];
  const editedAddress = savedAddresses.find((item) => item.id === editing);
  const formOpen = editing !== null || !selectedSaved;
  const draft: AddressDraft = typed ?? {
    label: "Home",
    firstName: me?.firstName ?? "",
    lastName: me?.lastName ?? "",
    phone: me?.phone ?? "",
    addressLine: "",
    town: "",
    county: "",
    isDefault: false,
  };
  const chosen = formOpen || !selectedSaved ? draft : selectedSaved;
  const deliveryAddress = {
    firstName: chosen.firstName,
    lastName: chosen.lastName,
    phone: chosen.phone,
    addressLine: chosen.addressLine,
    town: chosen.town,
    county: chosen.county,
  };
  const paymentPhone = mpesaPhone ?? deliveryAddress.phone;
  const addressBookFull = !editedAddress && savedAddresses.length >= MAX_ADDRESSES;
  const saveAddress = useMutation({
    mutationFn: () =>
      apiRequest<SavedAddress>(
        editedAddress ? `auth/addresses/${editedAddress.id}` : "auth/addresses",
        { method: editedAddress ? "PATCH" : "POST", body: JSON.stringify(draft) },
      ),
    onSuccess: (saved) => {
      client.setQueryData<SavedAddress[]>(["addresses"], (current = []) => {
        const others = current
          .filter((item) => item.id !== saved.id)
          .map((item) => (saved.isDefault ? { ...item, isDefault: false } : item));
        return [...others, saved];
      });
      client.invalidateQueries({ queryKey: ["addresses"] });
      setSelectedAddressId(saved.id);
      closeAddressForm();
    },
  });
  function openAddressForm(id: string, values: AddressDraft | null) {
    setEditing(id);
    setTyped(values);
    setMpesaPhone(null);
    saveAddress.reset();
  }
  function closeAddressForm() {
    setEditing(null);
    setTyped(null);
    saveAddress.reset();
  }
  // Zones serve listed counties; until a county is typed, every zone is shown.
  const county = deliveryAddress.county
    .trim()
    .toLowerCase()
    .replace(/\s+county$/, "");
  const subtotal = cart?.totals.subtotal ?? 0;
  const options =
    delivery?.options.filter(
      (item) => !county || !item.areas?.length || item.areas.includes(county),
    ) ?? [];
  const meetsMinimum = (item: DeliveryOption) => subtotal >= (item.minOrder ?? 0);
  const feeFor = (item: DeliveryOption) =>
    item.freeFrom && subtotal >= item.freeFrom ? 0 : item.price;
  const optionId =
    options.find((item) => item.id === option && meetsMinimum(item))?.id ||
    options.find((item) => item.id === cart?.deliveryOptionId && meetsMinimum(item))?.id ||
    options.find(meetsMinimum)?.id ||
    "";
  const selected = options.find((item) => item.id === optionId);
  // Paying in person happens at the shop counter, so delivered orders are M-Pesa only.
  const isPickup = optionId === "pickup";
  const method = isPickup ? chosenMethod : "mpesa";
  const deliveryFee = selected ? feeFor(selected) : 0;
  const grandTotal = subtotal + deliveryFee;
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
          address: deliveryAddress,
          paymentMethod: method,
          mpesaPhone: method === "mpesa" ? paymentPhone : undefined,
        }),
      });
    },
    onSuccess: (data) => {
      sessionStorage.removeItem("emmac_checkout_key");
      client.invalidateQueries({ queryKey: ["cart"] });
      // The API also saves the address of every order it accepts.
      client.invalidateQueries({ queryKey: ["addresses"] });
      router.push(`/orders/${data.order.reference}`);
    },
  });
  const next = async () => {
    if (!form.current?.reportValidity()) return;
    if (step === "delivery" && selected) {
      if (formOpen && !addressBookFull) {
        try {
          await saveAddress.mutateAsync();
        } catch {
          // A failed edit is shown. A new address can still be ordered to, and
          // the API saves it again with the order.
          if (editedAddress) return;
        }
      }
      setStep("payment");
    } else if (step === "payment") setStep("review");
  };
  const back = () => {
    if (step === "review") setStep("payment");
    else if (step === "payment") setStep("delivery");
    // Return to the bag rather than open it again, so its own back button
    // does not lead here.
    else if (!returnTo((url) => url.pathname === "/cart")) router.replace("/cart");
  };
  const backLabel = step === "delivery" ? "Back to bag" : "Previous step";
  const content = (
    <div className="container flow-page checkout-page">
      <button type="button" onClick={back} className="flow-back">
        <ArrowLeft size={17} /> {backLabel}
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
      {!loading && !me ? (
        <div className="empty-state">
          <h2>Sign in to finish your order.</h2>
          <p>Your bag will be here when you return.</p>
          <Link href="/account?next=/checkout" className="button button-dark">
            Sign in or create account
          </Link>
        </div>
      ) : !loading && (cartError || deliveryError) ? (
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
        <Skeleton loading={loading} label="Preparing your checkout">
          <div
            className="checkout-steps"
            ref={progress}
            tabIndex={-1}
            role="group"
            aria-label="Checkout progress"
          >
            {steps.map((item, index) => (
              <div
                key={item.id}
                aria-current={index === currentIndex ? "step" : undefined}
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
                  {formOpen ? (
                    <AddressForm
                      title={
                        editedAddress
                          ? "Edit address"
                          : selectedSaved
                            ? "New address"
                            : "Delivery address"
                      }
                      note={
                        addressBookFull
                          ? `You already have ${MAX_ADDRESSES} saved addresses, so this one is used for this order only.`
                          : editedAddress
                            ? "Your changes are saved when you continue."
                            : "We’ll save this address for your next order."
                      }
                      draft={draft}
                      onChange={setTyped}
                      onCancel={selectedSaved && closeAddressForm}
                      canChooseDefault={
                        Boolean(selectedSaved) && !addressBookFull && !editedAddress?.isDefault
                      }
                    />
                  ) : (
                    <SavedAddressPicker
                      addresses={savedAddresses}
                      selectedId={selectedSaved?.id}
                      onSelect={(item) => {
                        setSelectedAddressId(item.id);
                        setMpesaPhone(null);
                      }}
                      onEdit={({ id, ...values }) => openAddressForm(id, values)}
                      onAdd={() => openAddressForm("new", null)}
                    />
                  )}
                  {saveAddress.isError && editedAddress && (
                    <p role="alert" className="form-error">
                      {saveAddress.error.message}
                    </p>
                  )}
                  <section className="flow-panel">
                    <h2>
                      <PackageCheck size={22} /> Delivery method
                    </h2>
                    <div className="flow-option-list">
                      {options.map((item) => {
                        const allowed = meetsMinimum(item);
                        return (
                          <label
                            className={`flow-option${allowed ? "" : " is-disabled"}`}
                            key={item.id}
                          >
                            <input
                              type="radio"
                              name="delivery"
                              checked={optionId === item.id}
                              disabled={!allowed}
                              onChange={() => setOption(item.id)}
                            />
                            <span>
                              <strong>{item.label}</strong>
                              <small>
                                {allowed
                                  ? `${item.description} · ${item.eta}`
                                  : `Add ${money((item.minOrder ?? 0) - subtotal)} more to use this option`}
                              </small>
                            </span>
                            <b>{feeFor(item) === 0 ? "Free" : money(feeFor(item))}</b>
                          </label>
                        );
                      })}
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
                    <label className={`flow-payment-card${isPickup ? "" : " is-disabled"}`}>
                      <input
                        type="radio"
                        name="payment"
                        disabled={!isPickup}
                        checked={method === "cod"}
                        onChange={() => {
                          setMethod("cod");
                          checkout.reset();
                        }}
                      />
                      <span>
                        <strong>Pay at the shop</strong>
                        <small>
                          {isPickup
                            ? "Pay by M-Pesa or cash when you collect your order"
                            : "Only for pickup. Delivered orders are paid by M-Pesa"}
                        </small>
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
                          value={paymentPhone}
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
                      {deliveryAddress.firstName} {deliveryAddress.lastName} ·{" "}
                      {deliveryAddress.phone}
                    </p>
                    <p>
                      {deliveryAddress.addressLine}, {deliveryAddress.town},{" "}
                      {deliveryAddress.county}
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
                    <p>
                      {method === "mpesa"
                        ? `M-Pesa · ${paymentPhone}`
                        : "Pay at the shop when you collect"}
                    </p>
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
                    ? isPickup
                      ? "M-Pesa is unavailable right now. Choose pay at the shop or try again later."
                      : "M-Pesa is unavailable right now. Please try again later, or choose pickup and pay at the shop."
                    : checkout.error.message}
                </p>
              )}
              <div className="checkout-actions">
                <div className="checkout-action-total" aria-live="polite">
                  <span>Total</span>
                  <strong>{money(grandTotal)}</strong>
                </div>
                {step === "review" ? (
                  <button
                    type="submit"
                    className="button button-dark full-width"
                    disabled={checkout.isPending}
                  >
                    <LockKeyhole size={18} aria-hidden="true" />
                    {checkout.isPending ? (
                      "Placing your order..."
                    ) : (
                      <span>
                        Place order
                        <span className="checkout-submit-price"> · {money(grandTotal)}</span>
                      </span>
                    )}
                  </button>
                ) : (
                  <button
                    type="button"
                    className="button button-dark full-width"
                    onClick={next}
                    disabled={saveAddress.isPending}
                  >
                    {saveAddress.isPending
                      ? "Saving address..."
                      : `Continue to ${step === "delivery" ? "payment" : "review"}`}{" "}
                    <ArrowRight size={18} aria-hidden="true" />
                  </button>
                )}
              </div>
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
        </Skeleton>
      )}
    </div>
  );
  return (
    <>
      <MobileAppBar title="Checkout" onBack={back} backLabel={backLabel} />
      {content}
    </>
  );
}
