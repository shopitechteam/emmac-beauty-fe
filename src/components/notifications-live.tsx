"use client";

import { useQueryClient } from "@tanstack/react-query";
import { Bell, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { notificationsKey, stockAlertsKey, useMarkRead } from "@/lib/notifications";
import type { AppNotification } from "@/lib/types";
import { useShopper } from "@/lib/use-shopper";

const showFor = 8_000;

/**
 * Keeps a signed-in customer's page up to date: new notifications appear as a
 * card, and badges and open order pages refresh by themselves. One stream per
 * visible tab; a hidden tab closes its own and catches up when shown again.
 */
export function NotificationsLive() {
  const client = useQueryClient();
  const router = useRouter();
  const { user } = useShopper();
  const userId = user?.id;
  const [cards, setCards] = useState<AppNotification[]>([]);
  const markRead = useMarkRead();
  const dismiss = (id: string) => setCards((list) => list.filter((item) => item.id !== id));

  useEffect(() => {
    if (!userId) return;
    let source: EventSource | undefined;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let failures = 0;
    let openedBefore = false;
    let stopped = false;
    const refresh = (...keys: string[][]) =>
      keys.forEach((queryKey) => void client.invalidateQueries({ queryKey }));
    const orderKeys = [["order"], ["my-orders"]];

    // An open product page may still say that the item is sold out.
    const refreshProductPage = () => {
      if (window.location.pathname.startsWith("/products/")) router.refresh();
    };

    const close = () => {
      clearTimeout(timer);
      source?.close();
      source = undefined;
    };
    const open = () => {
      if (stopped || source || document.hidden) return;
      const stream = new EventSource("/api/notifications/stream");
      source = stream;
      stream.addEventListener("ready", () => {
        failures = 0;
        // Anything that happened while the stream was closed.
        refresh(notificationsKey, ...(openedBefore ? [...orderKeys, stockAlertsKey] : []));
        if (openedBefore) refreshProductPage();
        openedBefore = true;
      });
      stream.addEventListener("notification", (event) => {
        const item = JSON.parse(event.data) as AppNotification;
        setCards((list) => [item, ...list.filter(({ id }) => id !== item.id)].slice(0, 3));
        setTimeout(() => setCards((list) => list.filter(({ id }) => id !== item.id)), showFor);
        refresh(notificationsKey);
        if (item.topic === "stock") {
          refresh(stockAlertsKey);
          refreshProductPage();
        }
      });
      stream.addEventListener("changed", (event) => {
        const { topics } = JSON.parse(event.data) as { topics: string[] };
        if (topics.includes("orders")) refresh(...orderKeys);
        if (topics.includes("notifications")) refresh(notificationsKey);
      });
      stream.addEventListener("error", () => {
        // A dropped connection reopens by itself; a refused one does not.
        if (stream.readyState !== EventSource.CLOSED || source !== stream) return;
        close();
        failures += 1;
        timer = setTimeout(
          async () => {
            // Renews an expired session. Signed out, this whole effect ends.
            await client.refetchQueries({ queryKey: ["me"] });
            open();
          },
          Math.min(2_000 * 2 ** failures, 120_000),
        );
      });
    };
    const onVisibility = () => (document.hidden ? close() : open());
    open();
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      stopped = true;
      document.removeEventListener("visibilitychange", onVisibility);
      close();
      setCards([]);
    };
  }, [userId, client, router]);

  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed inset-x-3 top-3 z-90 flex flex-col gap-2 sm:top-5 sm:right-5 sm:left-auto sm:w-96"
    >
      {cards.map((item) => (
        <div
          key={item.id}
          className="pointer-events-auto flex items-start gap-1 rounded-2xl border border-emmac-line bg-emmac-paper p-2 shadow-[0_12px_36px_#6b263e2e]"
        >
          <Link
            href={item.href}
            onClick={() => {
              markRead.mutate({ ids: [item.id] });
              dismiss(item.id);
            }}
            className="flex min-w-0 flex-1 items-start gap-3 rounded-xl p-2 hover:bg-emmac-pale/60"
          >
            <span className="grid size-9 shrink-0 place-items-center rounded-full bg-emmac-berry text-white">
              <Bell size={17} aria-hidden="true" />
            </span>
            <span className="min-w-0">
              <strong className="block text-sm text-emmac-ink">{item.title}</strong>
              <span className="mt-0.5 line-clamp-2 block text-[13px] leading-snug text-emmac-muted">
                {item.body}
              </span>
            </span>
          </Link>
          <button
            type="button"
            aria-label="Dismiss notification"
            onClick={() => dismiss(item.id)}
            className="grid size-11 shrink-0 place-items-center rounded-full text-emmac-muted hover:bg-emmac-pale"
          >
            <X size={17} aria-hidden="true" />
          </button>
        </div>
      ))}
    </div>
  );
}
