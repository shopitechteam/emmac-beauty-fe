"use client";
import Image from "next/image";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowRight,
  Check,
  CheckCircle2,
  Clock3,
  MapPin,
  PackageCheck,
  RefreshCcw,
  Truck,
} from "lucide-react";
import { apiRequest } from "@/lib/client-api";
import { money } from "@/lib/site";
import type { Order } from "@/lib/types";

function heading(order: Order) {
  if (order.status === "cancelled") return "This order was cancelled";
  if (order.payment.method === "mpesa" && order.payment.status === "pending")
    return "Confirm your M-Pesa payment";
  if (order.payment.status === "needs_review") return "We are checking your payment";
  if (order.status === "delivered") return "Your order was delivered";
  if (order.status === "shipped") return "Your order is on its way";
  if (order.payment.method === "cod") return "Your order is placed";
  return "Your payment is confirmed";
}
export default function OrderPage() {
  const { reference } = useParams<{ reference: string }>();
  const client = useQueryClient();
  const {
    data: order,
    isPending,
    isError,
  } = useQuery({
    queryKey: ["order", reference],
    queryFn: () => apiRequest<Order>(`orders/${encodeURIComponent(reference)}`),
    refetchInterval: (query) =>
      query.state.data?.payment.method === "mpesa" && query.state.data?.payment.status === "pending"
        ? 15000
        : false,
  });
  const verify = useMutation({
    mutationFn: () =>
      apiRequest<Order>(`orders/${encodeURIComponent(reference)}/payment/verify`, {
        method: "POST",
      }),
    onSuccess: (data) => client.setQueryData(["order", reference], data),
  });
  const active =
    order?.status === "delivered"
      ? 3
      : order?.status === "shipped"
        ? 2
        : order?.status === "processing"
          ? 1
          : 0;
  return (
    <div className="container flow-page order-flow-page">
      {isPending ? (
        <p className="loading-line">Finding your order...</p>
      ) : isError || !order ? (
        <div className="empty-state">
          <h2>We could not find this order.</h2>
          <Link href="/account" className="button button-dark">
            Go to account
          </Link>
        </div>
      ) : (
        <>
          <div className="order-confirm-header">
            <span className="order-confirm-icon">
              {order.status === "cancelled" ? <Clock3 size={30} /> : <CheckCircle2 size={30} />}
            </span>
            <span className="eyebrow">Emmac order {order.reference}</span>
            <h1>{heading(order)}</h1>
            <p>
              {order.payment.method === "cod"
                ? "You can pay when your order arrives."
                : order.payment.status === "pending"
                  ? "Complete the M-Pesa prompt on your phone to confirm payment."
                  : "We will keep you updated as your order progresses."}
            </p>
          </div>
          {order.payment.method === "mpesa" && order.payment.status === "pending" && (
            <div className="order-payment-prompt">
              <div>
                <strong>Waiting for M-Pesa confirmation</strong>
                <p>
                  Approve the prompt on your phone. This page checks automatically, or you can check
                  now.
                </p>
              </div>
              <button
                type="button"
                className="button button-outline"
                disabled={verify.isPending}
                onClick={() => verify.mutate()}
              >
                <RefreshCcw size={17} /> {verify.isPending ? "Checking..." : "Check payment"}
              </button>
            </div>
          )}
          {order.payment.status === "needs_review" && (
            <p className="order-payment-prompt">
              We could not confirm this payment automatically. Please keep your M-Pesa message while
              our team checks it.
            </p>
          )}
          {verify.isError && (
            <p role="alert" className="form-error">
              {verify.error.message}
            </p>
          )}
          <div className="flow-grid order-flow-grid">
            <div>
              {order.status !== "cancelled" && (
                <section className="flow-panel order-progress">
                  <h2>What happens next</h2>
                  <ol>
                    {[
                      { label: "Order placed", icon: Check },
                      { label: "Preparing your order", icon: PackageCheck },
                      { label: "On its way", icon: Truck },
                      { label: "Delivered", icon: CheckCircle2 },
                    ].map(({ label, icon: Icon }, index) => (
                      <li key={label} className={index <= active ? "is-active" : ""}>
                        <span>
                          <Icon size={17} />
                        </span>
                        <div>
                          <strong>{label}</strong>
                          {index === 0 && <small>We received your order.</small>}
                          {index === 1 && <small>Your items are being prepared.</small>}
                          {index === 2 && <small>Delivery is in progress.</small>}
                          {index === 3 && <small>Enjoy your Emmac finds.</small>}
                        </div>
                      </li>
                    ))}
                  </ol>
                </section>
              )}
              <section className="flow-panel order-details">
                <h2>
                  <MapPin size={20} /> Delivery details
                </h2>
                <p>{order.delivery.label}</p>
                <p>
                  {[
                    order.delivery.address.addressLine,
                    order.delivery.address.town,
                    order.delivery.address.county,
                  ]
                    .filter(Boolean)
                    .join(", ")}
                </p>
                <p>{order.delivery.address.phone}</p>
              </section>
            </div>
            <aside className="flow-summary order-receipt">
              <h2>Order summary</h2>
              {order.items.map((item) => (
                <div className="order-receipt-item" key={item.id}>
                  <div className="order-receipt-image">
                    {item.imageUrl ? (
                      <Image src={item.imageUrl} alt="" fill unoptimized sizes="52px" />
                    ) : (
                      <PackageCheck size={20} />
                    )}
                  </div>
                  <span>
                    {item.name} × {item.quantity}
                  </span>
                  <strong>{money(item.lineTotal)}</strong>
                </div>
              ))}
              <div>
                <span>Subtotal</span>
                <strong>{money(order.totals.subtotal)}</strong>
              </div>
              <div>
                <span>Delivery</span>
                <strong>
                  {order.totals.deliveryFee ? money(order.totals.deliveryFee) : "Free"}
                </strong>
              </div>
              <div className="flow-summary-total">
                <strong>Total</strong>
                <strong>{money(order.totals.total)}</strong>
              </div>
              <Link href="/shop" className="button button-outline full-width">
                Continue shopping <ArrowRight size={17} />
              </Link>
            </aside>
          </div>
        </>
      )}
    </div>
  );
}
