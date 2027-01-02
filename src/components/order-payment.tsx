"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  AlertTriangle,
  CheckCircle2,
  Hourglass,
  RefreshCcw,
  RotateCcw,
  XCircle,
} from "lucide-react";
import { apiRequest } from "@/lib/client-api";
import { money } from "@/lib/site";
import type { Cart, Order } from "@/lib/types";

const time = new Intl.DateTimeFormat("en-KE", {
  timeZone: "Africa/Nairobi",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
});
const dateTime = new Intl.DateTimeFormat("en-KE", {
  timeZone: "Africa/Nairobi",
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
});

/** +254712345678 → 0712 345 678 */
export function localPhone(phone = "") {
  const digits = phone.replace(/^\+?254/, "0");
  return digits.length === 10
    ? `${digits.slice(0, 4)} ${digits.slice(4, 7)} ${digits.slice(7)}`
    : phone;
}

/** How often the order page asks for news, by payment state. */
export function paymentPollInterval(order: Order | undefined): number | false {
  if (!order || order.payment.method !== "mpesa") return false;
  if (order.payment.status === "pending") {
    const since = Date.parse(order.payment.promptedAt || order.createdAt);
    // Most answers arrive within a minute or two of the prompt.
    return Date.now() - since < 3 * 60_000 ? 3_000 : 10_000;
  }
  if (order.payment.status === "needs_review") return 30_000;
  return false;
}

function useNow(active: boolean) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!active) return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [active]);
  return now;
}

function elapsed(ms: number) {
  const seconds = Math.max(0, Math.floor(ms / 1000));
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

/** Puts the order's items back in the bag so the buyer can pay again. */
function useTryAgain(order: Order) {
  const client = useQueryClient();
  const router = useRouter();
  return useMutation({
    mutationFn: async () => {
      const cart = await apiRequest<Cart>("cart");
      const inBag = new Set(cart.lines.map((line) => line.variantId));
      const unavailable: string[] = [];
      for (const item of order.items) {
        if (inBag.has(item.variantId)) continue;
        try {
          await apiRequest<Cart>("cart/items", {
            method: "POST",
            body: JSON.stringify({
              productId: item.productId,
              variantId: item.variantId,
              quantity: item.quantity,
            }),
          });
        } catch {
          unavailable.push(item.name);
        }
      }
      if (unavailable.length === order.items.length)
        throw new Error("These items are no longer available.");
      return unavailable;
    },
    onSuccess: async (unavailable) => {
      await client.invalidateQueries({ queryKey: ["cart"] });
      // Show the bag when something could not be added back.
      router.push(unavailable.length ? "/cart" : "/checkout");
    },
  });
}

export function PaymentStatus({
  order,
  checking,
  onCheck,
}: {
  order: Order;
  checking: boolean;
  onCheck: () => void;
}) {
  const { payment } = order;
  const pending = payment.method === "mpesa" && payment.status === "pending";
  const now = useNow(pending);
  const tryAgain = useTryAgain(order);
  if (payment.method !== "mpesa") return null;

  if (pending) {
    const sentAt = payment.promptedAt ? Date.parse(payment.promptedAt) : undefined;
    const waited = sentAt ? now - sentAt : 0;
    return (
      <section className="order-payment-status is-pending" aria-live="polite">
        <Hourglass size={22} aria-hidden />
        <div>
          <strong>Approve the M-Pesa prompt on your phone</strong>
          <p>
            {sentAt
              ? `Prompt sent to ${localPhone(payment.phone)} at ${time.format(sentAt)} · waiting ${elapsed(waited)}`
              : `Sending a prompt to ${localPhone(payment.phone)}…`}
          </p>
          <p>
            Enter your M-Pesa PIN to pay {money(order.totals.total)}. This page updates on its own.
          </p>
          {waited > 90_000 && (
            <p>
              Prompt expired or never arrived? Stay here. We will show the result as soon as M-Pesa
              answers, and you can try again if it did not go through.
            </p>
          )}
        </div>
        <button
          type="button"
          className="button button-outline"
          disabled={checking}
          onClick={onCheck}
        >
          <RefreshCcw size={17} /> {checking ? "Checking..." : "Check payment"}
        </button>
      </section>
    );
  }
  if (payment.status === "paid") {
    return (
      <section className="order-payment-status is-paid" aria-live="polite">
        <CheckCircle2 size={22} aria-hidden />
        <div>
          <strong>Payment received</strong>
          {/* Server and browser may space the time differently. */}
          <p suppressHydrationWarning>
            {money(order.totals.total)} paid
            {payment.paidAt ? ` on ${dateTime.format(Date.parse(payment.paidAt))}` : ""}
            {payment.receipt ? ` · M-Pesa receipt ${payment.receipt}` : ""}
          </p>
        </div>
      </section>
    );
  }
  if (payment.status === "failed") {
    return (
      <section className="order-payment-status is-failed" role="alert">
        <XCircle size={22} aria-hidden />
        <div>
          <strong>Payment not completed</strong>
          <p>{payment.failureReason || "M-Pesa could not complete this payment."}</p>
          <p>
            No money was taken, and this order was cancelled. You can pay again with the same items.
          </p>
          {tryAgain.isError && <p className="form-error">{tryAgain.error.message}</p>}
        </div>
        <button
          type="button"
          className="button button-dark"
          disabled={tryAgain.isPending}
          onClick={() => tryAgain.mutate()}
        >
          <RotateCcw size={17} /> {tryAgain.isPending ? "Preparing..." : "Try again"}
        </button>
      </section>
    );
  }
  if (payment.status === "needs_review") {
    return (
      <section className="order-payment-status is-review" aria-live="polite">
        <AlertTriangle size={22} aria-hidden />
        <div>
          <strong>We are checking your payment</strong>
          <p>{payment.failureReason || "We could not confirm this payment automatically."}</p>
          <p>Keep your M-Pesa confirmation message. This page updates when the check is done.</p>
        </div>
      </section>
    );
  }
  return null;
}

export function PaymentActivity({ order }: { order: Order }) {
  const events = order.payment.events ?? [];
  if (order.payment.method !== "mpesa" || events.length === 0) return null;
  return (
    <section className="flow-panel order-payment-activity">
      <h2>Payment activity</h2>
      <ol>
        {events.map((event, index) => (
          <li key={`${event.at}-${index}`} className={`is-${event.type}`}>
            <time dateTime={event.at} suppressHydrationWarning>
              {dateTime.format(Date.parse(event.at))}
            </time>
            <span>{event.message}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}
