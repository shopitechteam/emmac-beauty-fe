"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, Clock3, PackageCheck, RefreshCcw } from "lucide-react";
import { apiRequest } from "@/lib/client-api";
import { money } from "@/lib/site";
import type { Order } from "@/lib/types";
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
    refetchInterval: (query) => (query.state.data?.payment.status === "pending" ? 15000 : false),
  });
  const verify = useMutation({
    mutationFn: () =>
      apiRequest<Order>(`orders/${encodeURIComponent(reference)}/payment/verify`, {
        method: "POST",
      }),
    onSuccess: (data) => client.setQueryData(["order", reference], data),
  });
  return (
    <>
      <div className="page-intro">
        <div className="container">
          <span className="eyebrow">Your Emmac order</span>
          <h1>
            Thank you, <em>beautiful.</em>
          </h1>
          <p>We are here to keep you in the loop.</p>
        </div>
      </div>
      <section className="section container order-page">
        {isPending ? (
          <p>Finding your order...</p>
        ) : isError || !order ? (
          <div className="empty-state">
            <h2>We could not find this order.</h2>
            <Link href="/account" className="button button-dark">
              Go to account
            </Link>
          </div>
        ) : (
          <div className="order-card">
            <div className="order-card-head">
              {order.payment.status === "paid" || order.payment.method === "cod" ? (
                <CheckCircle2 size={32} />
              ) : (
                <Clock3 size={32} />
              )}
              <div>
                <span className="eyebrow">Order {order.reference}</span>
                <h2>
                  {order.payment.status === "pending"
                    ? "Waiting for payment confirmation"
                    : order.payment.status === "paid"
                      ? "Your payment is confirmed"
                      : order.payment.status === "needs_review"
                        ? "We are checking your payment"
                        : order.status === "cancelled"
                          ? "This order was cancelled"
                          : "Your order is placed"}
                </h2>
                <p>Status: {order.status.replaceAll("_", " ")}</p>
              </div>
            </div>
            {order.payment.status === "pending" && (
              <div className="payment-note">
                <p>Complete the M-Pesa prompt on your phone. Confirmation can take a moment.</p>
                <button
                  className="button button-outline"
                  disabled={verify.isPending}
                  onClick={() => verify.mutate()}
                >
                  <RefreshCcw size={17} />
                  {verify.isPending ? "Checking..." : "Check payment"}
                </button>
              </div>
            )}
            {order.payment.status === "needs_review" && (
              <p className="payment-note">
                We could not confirm this payment automatically. Please keep your M-Pesa message
                while our team checks it.
              </p>
            )}
            {verify.isError && (
              <p role="alert" className="form-error">
                {verify.error.message}
              </p>
            )}
            <div className="order-lines">
              {order.items.map((item) => (
                <div key={item.id}>
                  <span>
                    <PackageCheck size={18} />
                    {item.name} × {item.quantity}
                  </span>
                  <strong>{money(item.lineTotal)}</strong>
                </div>
              ))}
            </div>
            <div className="summary-total">
              <strong>Order total</strong>
              <strong>{money(order.totals.total)}</strong>
            </div>
            <Link href="/shop" className="underlined-link">
              Continue exploring →
            </Link>
          </div>
        )}
      </section>
    </>
  );
}
