"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, ShoppingBag } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { apiRequest } from "@/lib/client-api";
import { isSample, sampleOrders } from "@/lib/samples";
import { money } from "@/lib/site";
import type { OrderSummary, Page } from "@/lib/types";
import { accountHref } from "./account-menu";

const filters = [
  { id: "all", label: "All", query: "" },
  { id: "processing", label: "Processing", query: "&status=pending,processing" },
  { id: "shipped", label: "On the way", query: "&status=shipped" },
  { id: "delivered", label: "Delivered", query: "&status=delivered" },
  { id: "failed", label: "Payment failed", query: "&paymentStatus=failed" },
  { id: "cancelled", label: "Cancelled", query: "&status=cancelled" },
  { id: "returned", label: "Returned", query: "&status=returned" },
];

const dateFormat = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "Africa/Nairobi",
});

/** The one thing to know about an order: a payment problem first, then where it is. */
function orderState(order: OrderSummary) {
  if (order.paymentStatus === "failed") return { label: "Payment failed", tone: "text-red-700" };
  if (order.status === "cancelled") return { label: "Cancelled", tone: "text-emmac-muted" };
  if (order.status === "returned") return { label: "Returned", tone: "text-emmac-muted" };
  if (order.paymentMethod === "mpesa" && order.paymentStatus === "pending")
    return { label: "Awaiting payment", tone: "text-amber-700" };
  if (order.paymentStatus === "needs_review")
    return { label: "Checking payment", tone: "text-amber-700" };
  if (order.status === "delivered") return { label: "Delivered", tone: "text-green-700" };
  if (order.status === "shipped") return { label: "On the way", tone: "text-emmac-rose" };
  return { label: "Processing", tone: "text-emmac-rose" };
}

function OrderCard({ order }: { order: OrderSummary }) {
  const state = orderState(order);
  return (
    // The Details link covers the whole card, so a tap anywhere opens the order.
    <li className="relative rounded-2xl border border-emmac-line bg-emmac-paper p-4 shadow-[0_4px_16px_#6b263e0f] transition-[border-color,box-shadow] hover:border-emmac-pink sm:p-5">
      <div className="flex items-baseline justify-between gap-3">
        <h3 className="min-w-0 font-emmac-body text-[15px] font-bold tracking-normal wrap-break-word text-emmac-ink">
          Order {order.reference}
        </h3>
        <time dateTime={order.createdAt} className="shrink-0 text-[13px] text-emmac-muted">
          {dateFormat.format(new Date(order.createdAt))}
        </time>
      </div>
      <dl className="mt-3 flex flex-wrap justify-between gap-x-4 gap-y-1.5 text-sm [&_dd]:m-0 [&_dd]:font-semibold [&_dd]:text-emmac-ink [&_div]:flex [&_div]:min-w-0 [&_div]:gap-1.5 [&_dt]:shrink-0 [&_dt]:text-emmac-muted">
        {order.trackingNumber ? (
          <div className="w-full">
            <dt>Tracking number:</dt>
            <dd className="truncate">{order.trackingNumber}</dd>
          </div>
        ) : (
          order.previewName && (
            <div className="w-full">
              <dt>Item:</dt>
              <dd className="truncate">{order.previewName}</dd>
            </div>
          )
        )}
        <div>
          <dt>Quantity:</dt>
          <dd>{order.itemCount}</dd>
        </div>
        <div>
          <dt>Total:</dt>
          <dd>{money(order.total)}</dd>
        </div>
      </dl>
      <div className="mt-4 flex items-center justify-between gap-3">
        <Link
          href={`/orders/${encodeURIComponent(order.reference)}`}
          prefetch={isSample(order.id) ? false : undefined}
          aria-label={`Details of order ${order.reference}`}
          className="inline-flex min-h-10 items-center rounded-full border border-emmac-berry px-6 text-sm font-semibold text-emmac-berry after:absolute after:inset-0 after:rounded-2xl hover:bg-emmac-pale focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-emmac-rose"
        >
          Details
        </Link>
        <span className={`text-right text-sm font-bold ${state.tone}`}>{state.label}</span>
      </div>
    </li>
  );
}

const listClass = "grid grid-cols-1 gap-3.5 sm:gap-4 xl:grid-cols-2";

export function OrderHistory({ compact = false }: { compact?: boolean }) {
  // The filter lives in the address, so coming back from an order keeps it.
  const requested = useSearchParams().get("show");
  const filter = (!compact && filters.find((item) => item.id === requested)) || filters[0];
  const [paging, setPaging] = useState({ filter: filter.id, page: 1 });
  const page = paging.filter === filter.id ? paging.page : 1;
  const { data, isPending, isPlaceholderData, isError, refetch } = useQuery({
    queryKey: ["my-orders", filter.id, page, compact],
    queryFn: () =>
      apiRequest<Page<OrderSummary>>(
        `orders?page=${page}&limit=${compact ? 3 : 10}${filter.query}`,
      ),
    // Paging keeps the old list in place; another filter shows the skeleton.
    placeholderData: (previous, query) => (query?.queryKey[1] === filter.id ? previous : undefined),
  });
  const orders = data?.items ?? sampleOrders(3);
  const pills = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const row = pills.current;
    const active = row?.querySelector<HTMLElement>("[aria-pressed=true]");
    if (row && active)
      row.scrollTo({ left: active.offsetLeft - (row.clientWidth - active.clientWidth) / 2 });
  }, [filter.id]);
  // Only the address changes, so the pill answers at once with no page load.
  const choose = (id: string) =>
    window.history.replaceState(
      null,
      "",
      `${accountHref("orders")}${id === "all" ? "" : `&show=${id}`}`,
    );
  const turnTo = (next: number) => {
    setPaging({ filter: filter.id, page: next });
    window.scrollTo({ top: 0 });
  };

  return (
    <section aria-labelledby={compact ? "recent-orders-heading" : "orders-heading"}>
      {/* On phones the app bar already says "My orders". */}
      <div
        className={`mb-4 flex flex-wrap items-end justify-between gap-3${compact ? "" : " max-[760px]:sr-only"}`}
      >
        <h2
          id={compact ? "recent-orders-heading" : "orders-heading"}
          className="font-emmac-display text-2xl text-emmac-berry sm:text-3xl"
        >
          {compact ? "Recent orders" : "My orders"}
        </h2>
        {compact && (
          <Link
            href={accountHref("orders")}
            className="text-sm font-semibold text-emmac-rose underline underline-offset-4"
          >
            See all orders
          </Link>
        )}
      </div>
      {!compact && (
        <div
          ref={pills}
          role="group"
          aria-label="Filter orders"
          className="relative mb-2.5 flex gap-2 overflow-x-auto py-1.5 scrollbar-none max-[760px]:rounded-full min-[761px]:flex-wrap [&::-webkit-scrollbar]:hidden"
        >
          {filters.map((item) => (
            <button
              key={item.id}
              type="button"
              aria-pressed={item.id === filter.id}
              onClick={() => choose(item.id)}
              className={`relative h-8.5 shrink-0 rounded-full border px-3.5 text-[13px] font-semibold whitespace-nowrap transition-colors after:absolute after:inset-x-0 after:-inset-y-1.5 ${
                item.id === filter.id
                  ? "border-emmac-berry bg-emmac-berry text-white"
                  : "border-emmac-line bg-emmac-paper text-emmac-ink hover:border-emmac-pink"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      )}
      {isError ? (
        <p role="alert" className="rounded-2xl bg-red-50 p-4 text-sm text-red-700">
          Orders are unavailable.{" "}
          <button type="button" className="font-semibold underline" onClick={() => refetch()}>
            Try again
          </button>
        </p>
      ) : orders.length ? (
        <Skeleton loading={isPending} label="Loading orders">
          <ul className={`${listClass} ${isPlaceholderData ? "opacity-60" : ""}`}>
            {orders.map((order) => (
              <OrderCard key={order.id} order={order} />
            ))}
          </ul>
        </Skeleton>
      ) : (
        <div className="rounded-2xl border border-emmac-line bg-emmac-paper px-5 py-12 text-center">
          <span className="mx-auto grid size-14 place-items-center rounded-full bg-emmac-pale text-emmac-rose">
            <ShoppingBag size={24} aria-hidden="true" />
          </span>
          <h3 className="mt-4 font-semibold text-emmac-ink">
            {filter.id === "all" ? "No orders yet" : "Nothing here"}
          </h3>
          <p className="mt-1 text-sm text-emmac-muted">
            {filter.id === "all"
              ? "Your first order will appear here."
              : `You have no orders under “${filter.label}”.`}
          </p>
          {filter.id === "all" ? (
            <Link
              href="/shop"
              className="mt-4 inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-emmac-rose"
            >
              Explore the shop <ArrowRight size={16} aria-hidden="true" />
            </Link>
          ) : (
            <button
              type="button"
              onClick={() => choose("all")}
              className="mt-4 min-h-11 text-sm font-semibold text-emmac-rose"
            >
              Show all orders
            </button>
          )}
        </div>
      )}
      {!compact && data && data.meta.pages > 1 && (
        <div className="mt-5 flex items-center justify-between text-sm">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => turnTo(page - 1)}
            className="min-h-11 font-semibold text-emmac-rose disabled:opacity-40"
          >
            Previous
          </button>
          <span className="text-emmac-muted">
            Page {page} of {data.meta.pages}
          </span>
          <button
            type="button"
            disabled={!data.meta.hasNextPage}
            onClick={() => turnTo(page + 1)}
            className="min-h-11 font-semibold text-emmac-rose disabled:opacity-40"
          >
            Next
          </button>
        </div>
      )}
    </section>
  );
}
