"use client";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { useParams } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowRight,
  Check,
  CheckCircle2,
  Clock3,
  Download,
  MapPin,
  PackageCheck,
  Store,
  Truck,
  XCircle,
} from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { apiRequest } from "@/lib/client-api";
import { sampleOrder } from "@/lib/samples";
import { money, receiptHref } from "@/lib/site";
import type { Order } from "@/lib/types";
import { PaymentActivity, PaymentStatus, paymentPollInterval } from "@/components/order-payment";

function heading(order: Order) {
  if (order.payment.status === "failed") return "Your payment was not completed";
  if (order.status === "cancelled") return "This order was cancelled";
  if (order.status === "returned") return "Your order was returned";
  if (order.payment.method === "mpesa" && order.payment.status === "pending")
    return "Confirm your M-Pesa payment";
  if (order.payment.status === "needs_review") return "We are checking your payment";
  if (order.status === "delivered") return "Your order was delivered";
  if (order.status === "shipped")
    return order.delivery.isPickup ? "Your order is ready to collect" : "Your order is on its way";
  if (order.payment.method === "cod") return "Your order is placed";
  return "Your payment is confirmed";
}
function HeaderIcon({ order }: { order: Order }) {
  if (order.payment.status === "failed") return <XCircle size={30} />;
  const settled = order.payment.method === "cod" || order.payment.status === "paid";
  return order.status !== "cancelled" && order.status !== "returned" && settled ? (
    <CheckCircle2 size={30} />
  ) : (
    <Clock3 size={30} />
  );
}
export default function OrderPage() {
  const { reference } = useParams<{ reference: string }>();
  const client = useQueryClient();
  const [cancelOpen, setCancelOpen] = useState(false);
  const { data, isPending, isError } = useQuery({
    queryKey: ["order", reference],
    queryFn: () => apiRequest<Order>(`orders/${encodeURIComponent(reference)}`),
    refetchInterval: (query) => paymentPollInterval(query.state.data),
  });
  const order = data ?? (isPending ? sampleOrder : undefined);
  const verify = useMutation({
    mutationFn: () =>
      apiRequest<Order>(`orders/${encodeURIComponent(reference)}/payment/verify`, {
        method: "POST",
      }),
    onSuccess: (data) => client.setQueryData(["order", reference], data),
  });
  const cancel = useMutation({
    mutationFn: () =>
      apiRequest<Order>(`orders/${encodeURIComponent(reference)}/cancel`, {
        method: "POST",
        body: JSON.stringify({ reason: "Cancelled by customer" }),
      }),
    onSuccess: (data) => {
      client.setQueryData(["order", reference], data);
      client.invalidateQueries({ queryKey: ["my-orders"] });
      setCancelOpen(false);
    },
  });
  const canCancel =
    order?.payment.method === "cod" &&
    order.payment.status !== "paid" &&
    ["pending", "processing"].includes(order.status);
  const closed = order?.status === "cancelled" || order?.status === "returned";
  const refundDue = order?.refundDue ?? 0;
  const refunds = order?.payment.refunds ?? [];
  const refunded = order?.payment.refundedTotal ?? 0;
  const shipment = order?.delivery.shipment;
  const attempts = order?.delivery.attempts ?? [];
  const lastAttempt = attempts[attempts.length - 1];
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
      {(isError && !data) || !order ? (
        <div className="empty-state">
          <h2>We could not find this order.</h2>
          <Link href="/account" className="button button-dark">
            Go to account
          </Link>
        </div>
      ) : (
        <Skeleton loading={isPending} label="Loading your order">
          <div className="order-confirm-header">
            <span className="order-confirm-icon" aria-hidden="true">
              <HeaderIcon order={order} />
            </span>
            <span className="eyebrow">Emmac order {order.reference}</span>
            <h1>{heading(order)}</h1>
            <p>
              {order.status === "cancelled"
                ? order.cancellationReason || "This order will not be delivered."
                : order.status === "returned"
                  ? order.returns?.[order.returns.length - 1]?.reason ||
                    "The items came back to our shop."
                  : order.payment.method === "cod"
                    ? "Pay by M-Pesa or cash when you collect your order at our shop."
                    : order.payment.status === "pending"
                      ? "Complete the M-Pesa prompt on your phone to confirm payment."
                      : "We will keep you updated as your order progresses."}
            </p>
          </div>
          <PaymentStatus
            order={order}
            checking={verify.isPending}
            onCheck={() => verify.mutate()}
          />
          {verify.isError && (
            <p role="alert" className="form-error">
              {verify.error.message}
            </p>
          )}
          <div className="flow-grid order-flow-grid">
            <div>
              {(refundDue > 0 || refunds.length > 0) && (
                <section className="flow-panel" aria-live="polite">
                  <h2>Your refund</h2>
                  {refundDue > 0 && (
                    <p className="mt-2 text-sm">
                      We owe you <strong>{money(refundDue)}</strong>.{" "}
                      {order.payment.method === "mpesa"
                        ? `We will send it to your M-Pesa${order.payment.phone ? ` (${order.payment.phone})` : ""} and show it here once sent.`
                        : "Collect it at our shop, or call us to arrange M-Pesa."}
                    </p>
                  )}
                  {refunds.map((r) => (
                    <p key={r.id} className="mt-2 flex items-start gap-2 text-sm">
                      <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-emerald-700" />
                      <span>
                        {money(r.amount)} refunded{" "}
                        {r.method === "mpesa"
                          ? `to your M-Pesa, transaction ${r.reference}`
                          : "in cash at our shop"}{" "}
                        on{" "}
                        {new Date(r.at).toLocaleDateString("en-KE", {
                          day: "numeric",
                          month: "short",
                        })}
                        .
                      </span>
                    </p>
                  ))}
                </section>
              )}
              {order.status === "shipped" && lastAttempt && (
                <section className="flow-panel" role="status">
                  <h2>We could not deliver your order</h2>
                  <p className="mt-2 text-sm">
                    {lastAttempt.message} We will call you to arrange another delivery
                    {shipment?.riderPhone ? `, or call your rider on ${shipment.riderPhone}` : ""}.
                  </p>
                </section>
              )}
              {!closed && (
                <section className="flow-panel order-progress">
                  <h2>What happens next</h2>
                  <ol>
                    {[
                      { label: "Order placed", icon: Check },
                      { label: "Preparing your order", icon: PackageCheck },
                      {
                        label: order.delivery.isPickup ? "Ready to collect" : "On its way",
                        icon: order.delivery.isPickup ? Store : Truck,
                      },
                      {
                        label: order.delivery.isPickup ? "Collected" : "Delivered",
                        icon: CheckCircle2,
                      },
                    ].map(({ label, icon: Icon }, index) => (
                      <li
                        key={label}
                        className={index <= active ? "is-active" : ""}
                        aria-current={index === active ? "step" : undefined}
                      >
                        <span aria-hidden="true">
                          <Icon size={17} />
                        </span>
                        <div>
                          <strong>{label}</strong>
                          {index === 0 && <small>We received your order.</small>}
                          {index === 1 && <small>Your items are being prepared.</small>}
                          {index === 2 && (
                            <small>
                              {order.delivery.isPickup
                                ? "Collect it from our shop."
                                : "Delivery is in progress."}
                            </small>
                          )}
                          {index === 3 && <small>Enjoy your Emmac finds.</small>}
                        </div>
                      </li>
                    ))}
                  </ol>
                </section>
              )}
              {canCancel && (
                <section className="flow-panel">
                  <h2>Need to cancel?</h2>
                  <p className="mt-2 text-sm text-emmac-muted">
                    You can cancel this pay-at-the-shop order before you collect it.
                  </p>
                  {!cancelOpen ? (
                    <button
                      type="button"
                      onClick={() => setCancelOpen(true)}
                      className="mt-4 text-sm font-semibold text-red-700 underline underline-offset-4"
                    >
                      Cancel order
                    </button>
                  ) : (
                    <div className="mt-4 rounded-lg bg-red-50 p-4 text-sm text-red-800">
                      <p>Cancel order {order.reference}? Any reserved stock will be released.</p>
                      {cancel.isError && (
                        <p role="alert" className="mt-2">
                          {cancel.error.message}
                        </p>
                      )}
                      <div className="mt-3 flex flex-wrap gap-4">
                        <button
                          type="button"
                          onClick={() => setCancelOpen(false)}
                          className="font-semibold underline"
                        >
                          Keep order
                        </button>
                        <button
                          type="button"
                          disabled={cancel.isPending}
                          onClick={() => cancel.mutate()}
                          className="font-bold disabled:opacity-50"
                        >
                          {cancel.isPending ? "Cancelling..." : "Yes, cancel order"}
                        </button>
                      </div>
                    </div>
                  )}
                </section>
              )}
              <PaymentActivity order={order} />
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
                {shipment &&
                  (shipment.carrier || shipment.riderName || shipment.trackingNumber) && (
                    <div className="mt-3 border-t border-emmac-line pt-3 text-sm">
                      <p className="flex items-center gap-2 font-semibold">
                        <Truck size={16} />{" "}
                        {shipment.carrier ? `Sent with ${shipment.carrier}` : "On its way"}
                      </p>
                      {shipment.riderName && <p>Rider: {shipment.riderName}</p>}
                      {shipment.riderPhone && (
                        <p>
                          <a
                            href={`tel:${shipment.riderPhone}`}
                            className="font-semibold underline underline-offset-4"
                          >
                            Call {shipment.riderPhone}
                          </a>
                        </p>
                      )}
                      {shipment.trackingNumber && <p>Tracking number: {shipment.trackingNumber}</p>}
                    </div>
                  )}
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
              {refunded > 0 && (
                <div>
                  <span>Refunded</span>
                  <strong>−{money(refunded)}</strong>
                </div>
              )}
              {order.document && (
                // A plain link: the proxy answers with a file, not a page.
                <a
                  href={receiptHref(order.reference)}
                  className="button button-dark full-width mb-2.5"
                >
                  <Download size={17} aria-hidden="true" />
                  {order.document === "receipt"
                    ? "Download receipt"
                    : "Download order confirmation"}
                </a>
              )}
              <Link href="/shop" className="button button-outline full-width">
                Continue shopping <ArrowRight size={17} />
              </Link>
            </aside>
          </div>
        </Skeleton>
      )}
    </div>
  );
}
