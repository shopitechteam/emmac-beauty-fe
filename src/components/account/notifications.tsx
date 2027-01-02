"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Bell, CreditCard, Package, PackageCheck, Sparkles, Truck, X, XCircle } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { apiRequest } from "@/lib/client-api";
import { notificationsKey, stockAlertsKey, useMarkRead, useUnreadCount } from "@/lib/notifications";
import { sampleNotifications, samplePreferences } from "@/lib/samples";
import { canOptimizeImage } from "@/lib/site";
import type {
  AccountUser,
  AppNotification,
  NotificationPreferences,
  Page,
  StockAlerts,
} from "@/lib/types";
import { accountHref } from "./account-menu";

const cardClass = "rounded-2xl border border-emmac-line bg-emmac-paper";
const headingClass = "font-emmac-display text-2xl text-emmac-berry sm:text-3xl";

const icons: Record<string, typeof Bell> = {
  "stock.back": Sparkles,
  "order.shipped": Truck,
  "order.delivered": PackageCheck,
  "order.cancelled": XCircle,
  "order.review": CreditCard,
  "order.refund": CreditCard,
};

function when(iso: string) {
  const date = new Date(iso);
  const minutes = Math.round((Date.now() - date.getTime()) / 60_000);
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes} min ago`;
  if (minutes < 24 * 60) return `${Math.round(minutes / 60)} h ago`;
  if (minutes < 7 * 24 * 60) return `${Math.round(minutes / (24 * 60))} d ago`;
  return date.toLocaleDateString("en-KE", { day: "numeric", month: "short", year: "numeric" });
}

export function Notifications({ user }: { user: AccountUser }) {
  return (
    <div className="space-y-8">
      <Inbox user={user} />
      <Waiting />
      <Preferences />
    </div>
  );
}

function Inbox({ user }: { user: AccountUser }) {
  const [page, setPage] = useState(1);
  const unread = useUnreadCount(user);
  const markRead = useMarkRead();
  const { data, isPending, isError, refetch } = useQuery({
    queryKey: [...notificationsKey, "list", page],
    queryFn: () => apiRequest<Page<AppNotification>>(`notifications?page=${page}&limit=15`),
    placeholderData: (previous) => previous,
  });
  const items = data?.items ?? sampleNotifications;
  return (
    <section aria-labelledby="notifications-heading">
      <div className="mb-3 flex min-h-11 items-center justify-between gap-3">
        <h2 id="notifications-heading" className={`${headingClass} max-[760px]:sr-only`}>
          Notifications
        </h2>
        <p className="text-sm text-emmac-muted min-[761px]:hidden">
          {unread ? `${unread} unread` : "You are all caught up"}
        </p>
        {unread > 0 && (
          <button
            type="button"
            disabled={markRead.isPending}
            onClick={() => markRead.mutate({ all: true })}
            className="min-h-11 text-sm font-semibold text-emmac-rose underline underline-offset-4 disabled:opacity-50"
          >
            Mark all as read
          </button>
        )}
      </div>
      {isError ? (
        <p role="alert" className="rounded-2xl bg-red-50 p-4 text-sm text-red-700">
          Notifications are unavailable.{" "}
          <button type="button" className="font-semibold underline" onClick={() => refetch()}>
            Try again
          </button>
        </p>
      ) : items.length ? (
        <Skeleton loading={isPending} label="Loading notifications">
          <ul className={`${cardClass} divide-y divide-emmac-line overflow-hidden`}>
            {items.map((item) => {
              const Icon = icons[item.type] ?? (item.topic === "orders" ? Package : Bell);
              return (
                <li key={item.id}>
                  <Link
                    href={item.href}
                    onClick={() => {
                      if (!item.readAt) markRead.mutate({ ids: [item.id] });
                    }}
                    className={`flex items-start gap-3.5 px-4 py-3.5 hover:bg-emmac-pale/60 focus-visible:outline-offset-[-3px] ${item.readAt ? "" : "bg-emmac-pale/50"}`}
                  >
                    <span
                      className={`grid size-10 shrink-0 place-items-center rounded-full ${item.readAt ? "bg-emmac-pale text-emmac-berry" : "bg-emmac-berry text-white"}`}
                    >
                      <Icon size={19} aria-hidden="true" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-baseline justify-between gap-3">
                        <strong
                          className={`text-sm text-emmac-ink ${item.readAt ? "font-semibold" : "font-bold"}`}
                        >
                          {!item.readAt && <span className="sr-only">Unread: </span>}
                          {item.title}
                        </strong>
                        <time
                          dateTime={item.createdAt}
                          className="shrink-0 text-xs whitespace-nowrap text-emmac-muted"
                        >
                          {when(item.createdAt)}
                        </time>
                      </span>
                      <span className="mt-0.5 block text-sm leading-relaxed text-emmac-muted">
                        {item.body}
                      </span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </Skeleton>
      ) : (
        <div className={`${cardClass} px-5 py-12 text-center`}>
          <span className="mx-auto grid size-14 place-items-center rounded-full bg-emmac-pale text-emmac-rose">
            <Bell size={24} aria-hidden="true" />
          </span>
          <h3 className="mt-4 font-semibold text-emmac-ink">No notifications yet</h3>
          <p className="mt-1 text-sm text-emmac-muted">
            Order updates and back-in-stock news will appear here.
          </p>
        </div>
      )}
      {data && data.meta.pages > 1 && (
        <div className="mt-4 flex items-center justify-between text-sm">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage(page - 1)}
            className="min-h-11 font-semibold text-emmac-rose disabled:opacity-40"
          >
            Newer
          </button>
          <span className="text-emmac-muted">
            Page {page} of {data.meta.pages}
          </span>
          <button
            type="button"
            disabled={!data.meta.hasNextPage}
            onClick={() => setPage(page + 1)}
            className="min-h-11 font-semibold text-emmac-rose disabled:opacity-40"
          >
            Older
          </button>
        </div>
      )}
    </section>
  );
}

/** Sold-out items the customer asked about. */
function Waiting() {
  const client = useQueryClient();
  const { data } = useQuery({
    queryKey: [...stockAlertsKey, "all"],
    queryFn: () => apiRequest<StockAlerts>("stock-alerts"),
  });
  const remove = useMutation({
    mutationFn: (variantId: string) =>
      apiRequest(`stock-alerts/${variantId}`, { method: "DELETE" }),
    onSuccess: () => client.invalidateQueries({ queryKey: stockAlertsKey }),
  });
  if (!data?.items.length) return null;
  return (
    <section aria-labelledby="waiting-heading">
      <h2 id="waiting-heading" className={headingClass}>
        Waiting for stock
      </h2>
      <p className="mt-1 mb-3 text-sm text-emmac-muted">
        We will tell you as soon as these are available again.
      </p>
      <ul className={`${cardClass} divide-y divide-emmac-line`}>
        {data.items.map((item) => {
          const details = (
            <>
              <span className="relative size-14 shrink-0 overflow-hidden rounded-xl bg-emmac-pale">
                {item.imageUrl && (
                  <Image
                    src={item.imageUrl}
                    alt=""
                    fill
                    sizes="56px"
                    unoptimized={!canOptimizeImage(item.imageUrl)}
                    className="object-contain p-1"
                  />
                )}
              </span>
              <span className="min-w-0">
                <strong className="line-clamp-2 text-sm text-emmac-ink">{item.name}</strong>
                <span className="block text-xs text-emmac-muted">
                  {[item.brand, item.label].filter(Boolean).join(" · ")}
                </span>
              </span>
            </>
          );
          return (
            <li key={item.variantId} className="flex items-center gap-2 p-3">
              {item.href ? (
                <Link href={item.href} className="flex min-w-0 flex-1 items-center gap-3">
                  {details}
                </Link>
              ) : (
                <div className="flex min-w-0 flex-1 items-center gap-3">{details}</div>
              )}
              <button
                type="button"
                aria-label={`Stop waiting for ${item.name}`}
                disabled={remove.isPending}
                onClick={() => remove.mutate(item.variantId)}
                className="grid size-11 shrink-0 place-items-center rounded-full text-emmac-muted hover:bg-emmac-pale disabled:opacity-50"
              >
                <X size={18} aria-hidden="true" />
              </button>
            </li>
          );
        })}
      </ul>
      {remove.isError && (
        <p role="alert" className="mt-2 text-sm text-red-700">
          {remove.error.message}
        </p>
      )}
    </section>
  );
}

const channels = [
  { id: "email", label: "Email" },
  { id: "sms", label: "SMS" },
] as const;
const topics = [
  { id: "orders", label: "Order updates" },
  { id: "stock", label: "Back in stock" },
] as const;

function Preferences() {
  const client = useQueryClient();
  const key = [...notificationsKey, "preferences"];
  const { data: saved, isPending } = useQuery({
    queryKey: key,
    queryFn: () => apiRequest<NotificationPreferences>("notifications/preferences"),
  });
  const data = saved ?? (isPending ? samplePreferences : undefined);
  const save = useMutation({
    mutationFn: (input: Record<string, Record<string, boolean>>) =>
      apiRequest<NotificationPreferences>("notifications/preferences", {
        method: "PUT",
        body: JSON.stringify(input),
      }),
    onSuccess: (next) => {
      client.setQueryData(key, next);
      void client.invalidateQueries({ queryKey: stockAlertsKey });
    },
  });
  const shown = channels.filter(({ id }) => data?.[id].available);
  if (!data || !shown.length) return null;
  return (
    <section aria-labelledby="preferences-heading">
      <h2 id="preferences-heading" className={headingClass}>
        How we reach you
      </h2>
      <p className="mt-1 mb-3 text-sm text-emmac-muted">
        Everything appears here. Choose what we also send you.
      </p>
      <Skeleton loading={isPending} label="Loading your choices">
        <div className="grid gap-3 sm:grid-cols-2">
          {shown.map(({ id, label }) => (
            <fieldset key={id} className={`${cardClass} px-4 pt-3 pb-2`}>
              <legend className="sr-only">{label}</legend>
              <p className="text-sm font-semibold text-emmac-ink">{label}</p>
              <p className="text-xs wrap-anywhere text-emmac-muted">
                {data[id].to || (
                  <Link href={accountHref("profile")} className="underline">
                    Add your mobile number
                  </Link>
                )}
              </p>
              {topics.map((topic) => (
                <label
                  key={topic.id}
                  className="flex min-h-11 cursor-pointer items-center justify-between gap-3 text-sm text-emmac-ink"
                >
                  {topic.label}
                  <input
                    type="checkbox"
                    checked={data[id][topic.id]}
                    disabled={save.isPending}
                    onChange={(event) =>
                      save.mutate({ [id]: { [topic.id]: event.target.checked } })
                    }
                    className="size-5 accent-emmac-berry"
                  />
                </label>
              ))}
            </fieldset>
          ))}
        </div>
      </Skeleton>
      {save.isError && (
        <p role="alert" className="mt-2 text-sm text-red-700">
          {save.error.message}
        </p>
      )}
    </section>
  );
}
