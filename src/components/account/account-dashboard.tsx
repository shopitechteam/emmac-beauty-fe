"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight, LayoutDashboard, LogOut, MapPin, Package, UserRound } from "lucide-react";
import { useUnreadCount } from "@/lib/notifications";
import type { AccountUser } from "@/lib/types";
import { AddressBook } from "./address-book";
import {
  AccountMenu,
  UnreadBadge,
  accountHref,
  accountSections,
  type AccountTab,
} from "./account-menu";
import { ProfileSettings, SecuritySettings } from "./account-settings";
import { Notifications } from "./notifications";
import { OrderHistory } from "./order-history";

const tabs = [
  { id: "overview" as const, label: "Overview", icon: LayoutDashboard },
  ...accountSections,
];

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
  const unread = useUnreadCount(user);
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
                    {item.id === "notifications" && <UnreadBadge count={unread} />}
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
            {tab === "notifications" && <Notifications user={user} />}
            {tab === "addresses" && <AddressBook />}
            {tab === "profile" && <ProfileSettings user={user} />}
            {tab === "security" && <SecuritySettings user={user} onSignedOut={onSignedOut} />}
          </div>
        </div>
      </div>
    </>
  );
}
