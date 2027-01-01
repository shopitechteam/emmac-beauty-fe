"use client";

import Link from "next/link";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowRight,
  LayoutDashboard,
  LogOut,
  MapPin,
  Package,
  ShoppingBag,
  UserRound,
} from "lucide-react";
import { apiRequest } from "@/lib/client-api";
import { money } from "@/lib/site";
import type { AccountUser, OrderSummary, Page } from "@/lib/types";
import { AddressBook } from "./address-book";
import { AccountMenu, accountHref, accountSections, type AccountTab } from "./account-menu";
import { ProfileSettings, SecuritySettings } from "./account-settings";

const tabs = [
  { id: "overview" as const, label: "Overview", icon: LayoutDashboard },
  ...accountSections,
];
const dateFormat = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "Africa/Nairobi",
});
function statusLabel(status: string) {
  return status.replaceAll("_", " ").replace(/^./, (letter) => letter.toUpperCase());
}

/** Flags an M-Pesa payment the buyer should know about; settled ones need no badge. */
function PaymentBadge({ order }: { order: OrderSummary }) {
  if (order.paymentMethod !== "mpesa") return null;
  const badge = {
    pending: { label: "Awaiting payment", className: "bg-emmac-pale text-emmac-rose" },
    failed: { label: "Payment not completed", className: "bg-red-50 text-red-800" },
    needs_review: { label: "Checking payment", className: "bg-amber-50 text-amber-800" },
  }[order.paymentStatus];
  if (!badge) return null;
  return (
    <span className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${badge.className}`}>
      {badge.label}
    </span>
  );
}

function OrderHistory({ compact = false }: { compact?: boolean }) {
  const [page, setPage] = useState(1);
  const { data, isPending, isError, refetch } = useQuery({
    queryKey: ["my-orders", page, compact],
    queryFn: () => apiRequest<Page<OrderSummary>>(`orders?page=${page}&limit=${compact ? 3 : 10}`),
  });
  return (
    <section
      className="rounded-2xl border border-emmac-line bg-emmac-paper p-5 sm:p-7"
      aria-labelledby={compact ? "recent-orders-heading" : "orders-heading"}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-emmac-rose">
            Your beauty journey
          </p>
          <h2
            id={compact ? "recent-orders-heading" : "orders-heading"}
            className="mt-1 font-emmac-display text-2xl text-emmac-berry sm:text-3xl"
          >
            {compact ? "Recent orders" : "My orders"}
          </h2>
          <p className="mt-1.5 text-sm text-emmac-muted">Track the status of every Emmac order.</p>
        </div>
        {compact && (
          <Link
            href={accountHref("orders")}
            className="text-sm font-semibold text-emmac-rose underline underline-offset-4"
          >
            See all orders
          </Link>
        )}
      </div>
      {isPending ? (
        <p className="mt-6 text-sm text-emmac-muted">Loading orders...</p>
      ) : isError ? (
        <p role="alert" className="mt-6 rounded-lg bg-red-50 p-4 text-sm text-red-700">
          Orders are unavailable.{" "}
          <button type="button" className="font-semibold underline" onClick={() => refetch()}>
            Try again
          </button>
        </p>
      ) : data?.items.length ? (
        <div className="mt-6 divide-y divide-emmac-line border-y border-emmac-line">
          {data.items.map((order) => (
            <Link
              key={order.id}
              href={`/orders/${encodeURIComponent(order.reference)}`}
              className="group flex flex-wrap items-center justify-between gap-3 py-4 hover:bg-emmac-pale/30"
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <strong className="text-sm text-emmac-ink sm:text-base">{order.reference}</strong>
                  <span className="rounded-full bg-emmac-pale px-2.5 py-1 text-[11px] font-bold capitalize text-emmac-rose">
                    {statusLabel(order.status)}
                  </span>
                  <PaymentBadge order={order} />
                </div>
                <p className="mt-1.5 text-xs text-emmac-muted">
                  {dateFormat.format(new Date(order.createdAt))} · {order.itemCount}{" "}
                  {order.itemCount === 1 ? "item" : "items"}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <strong className="text-sm text-emmac-ink sm:text-base">
                  {money(order.total)}
                </strong>
                <ArrowRight
                  size={17}
                  className="text-emmac-rose transition-transform group-hover:translate-x-1"
                />
              </div>
            </Link>
          ))}
        </div>
      ) : (
        <div className="mt-6 rounded-xl border border-dashed border-emmac-line bg-emmac-pale/40 px-5 py-7 text-center">
          <ShoppingBag size={25} className="mx-auto text-emmac-rose" />
          <h3 className="mt-2 font-semibold text-emmac-ink">No orders yet</h3>
          <p className="mt-1 text-sm text-emmac-muted">Your first order will appear here.</p>
          <Link
            href="/shop"
            className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-emmac-rose"
          >
            Explore the shop <ArrowRight size={16} />
          </Link>
        </div>
      )}
      {!compact && data && data.meta.pages > 1 && (
        <div className="mt-5 flex items-center justify-between text-sm">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage(page - 1)}
            className="font-semibold text-emmac-rose disabled:opacity-40"
          >
            Previous
          </button>
          <span className="text-emmac-muted">
            Page {page} of {data.meta.pages}
          </span>
          <button
            type="button"
            disabled={!data.meta.hasNextPage}
            onClick={() => setPage(page + 1)}
            className="font-semibold text-emmac-rose disabled:opacity-40"
          >
            Next
          </button>
        </div>
      )}
    </section>
  );
}

export function AccountDashboard({
  tab,
  user,
  onSignedOut,
}: {
  tab: AccountTab;
  user: AccountUser;
  onSignedOut: (notice?: string) => Promise<void>;
}) {
  const [signingOut, setSigningOut] = useState(false);
  const [signOutError, setSignOutError] = useState("");
  const signOut = async () => {
    setSignOutError("");
    setSigningOut(true);
    try {
      await onSignedOut();
    } catch {
      setSignOutError("We couldn't sign you out. Please try again.");
    } finally {
      setSigningOut(false);
    }
  };
  return (
    <>
      <div className="account-mobile-only">
        {tab === "overview" && (
          <AccountMenu
            user={user}
            onSignOut={signOut}
            signingOut={signingOut}
            signOutError={signOutError}
          />
        )}
      </div>
      <div
        className={`container py-7 sm:py-10 lg:py-12${tab === "overview" ? " account-desktop-only" : ""}`}
      >
        <div className="account-desktop-only flex flex-wrap items-end justify-between gap-4 rounded-2xl border border-emmac-line bg-emmac-pale px-6 py-7 sm:px-9 sm:py-9">
          <div className="flex items-center gap-4">
            <span className="grid size-14 shrink-0 place-items-center rounded-full bg-emmac-berry font-emmac-display text-3xl text-white sm:size-16">
              {(user.firstName || user.email).slice(0, 1).toUpperCase()}
            </span>
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-emmac-rose">
                Your Emmac account
              </p>
              <h1 className="mt-1 font-emmac-display text-3xl leading-tight text-emmac-berry sm:text-4xl">
                Hello, {user.firstName || "beauty lover"}.
              </h1>
              <p className="mt-1 text-sm text-emmac-muted">{user.email}</p>
            </div>
          </div>
          <Link
            href="/shop"
            className="inline-flex items-center gap-2 rounded-lg bg-emmac-berry px-5 py-3 text-sm font-semibold text-white hover:bg-emmac-rose"
          >
            Continue shopping <ArrowRight size={17} />
          </Link>
        </div>
        <div className="grid gap-6 min-[761px]:mt-6 lg:grid-cols-[240px_minmax(0,1fr)] lg:gap-8">
          <aside className="account-desktop-only min-w-0">
            <nav
              aria-label="Account sections"
              className="flex gap-2 overflow-x-auto rounded-xl border border-emmac-line bg-emmac-paper p-2 lg:flex-col lg:overflow-visible"
            >
              {tabs.map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.id}
                    href={accountHref(item.id)}
                    aria-current={tab === item.id ? "page" : undefined}
                    className={`inline-flex shrink-0 items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-sm font-semibold transition-colors lg:w-full ${tab === item.id ? "bg-emmac-pale text-emmac-berry" : "text-emmac-muted hover:bg-emmac-pale/50 hover:text-emmac-ink"}`}
                  >
                    <Icon size={18} />
                    {item.label}
                  </Link>
                );
              })}
            </nav>
            <button
              type="button"
              onClick={signOut}
              disabled={signingOut}
              className="mt-3 inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-emmac-rose hover:text-emmac-berry disabled:opacity-50"
            >
              <LogOut size={18} />
              {signingOut ? "Signing out..." : "Sign out"}
            </button>
            {signOutError && (
              <p className="px-4 text-sm text-emmac-berry" role="alert">
                {signOutError}
              </p>
            )}
          </aside>
          <div className="min-w-0 space-y-5">
            {tab === "overview" && (
              <>
                <div className="grid gap-3 sm:grid-cols-3">
                  <Link
                    href={accountHref("orders")}
                    className="rounded-xl border border-emmac-line bg-emmac-paper p-4 text-left hover:border-emmac-pink"
                  >
                    <Package size={20} className="text-emmac-rose" />
                    <strong className="mt-3 block text-sm text-emmac-ink">Track orders</strong>
                    <span className="mt-1 block text-xs text-emmac-muted">
                      See purchases and payment status
                    </span>
                  </Link>
                  <Link
                    href={accountHref("addresses")}
                    className="rounded-xl border border-emmac-line bg-emmac-paper p-4 text-left hover:border-emmac-pink"
                  >
                    <MapPin size={20} className="text-emmac-rose" />
                    <strong className="mt-3 block text-sm text-emmac-ink">
                      Delivery addresses
                    </strong>
                    <span className="mt-1 block text-xs text-emmac-muted">
                      Save details for checkout
                    </span>
                  </Link>
                  <Link
                    href={accountHref("profile")}
                    className="rounded-xl border border-emmac-line bg-emmac-paper p-4 text-left hover:border-emmac-pink"
                  >
                    <UserRound size={20} className="text-emmac-rose" />
                    <strong className="mt-3 block text-sm text-emmac-ink">Personal details</strong>
                    <span className="mt-1 block text-xs text-emmac-muted">
                      Update your name and phone
                    </span>
                  </Link>
                </div>
                <OrderHistory compact />
                <AddressBook compact />
              </>
            )}
            {tab === "orders" && <OrderHistory />}
            {tab === "addresses" && <AddressBook />}
            {tab === "profile" && <ProfileSettings user={user} />}
            {tab === "security" && <SecuritySettings user={user} onSignedOut={onSignedOut} />}
          </div>
        </div>
      </div>
    </>
  );
}
