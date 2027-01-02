"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Bell, BellRing } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { ApiError, apiRequest } from "@/lib/client-api";
import { stockAlertsKey } from "@/lib/notifications";
import type { StockAlerts } from "@/lib/types";
import { useShopper } from "@/lib/use-shopper";

/** What a signed-out shopper asked for, kept while they sign in. */
const intentKey = "emmac-notify-me";

/** "Notify me when back" for one option of a product. */
export function useStockAlert({
  productId,
  slug,
  variantId,
  soldOut,
}: {
  productId: string;
  slug: string;
  variantId: string;
  soldOut: boolean;
}) {
  const router = useRouter();
  const client = useQueryClient();
  const { user } = useShopper();
  const key = [...stockAlertsKey, productId];
  const { data } = useQuery({
    queryKey: key,
    queryFn: () => apiRequest<StockAlerts>(`stock-alerts?productId=${productId}`),
    enabled: Boolean(user) && soldOut,
  });
  const change = useMutation({
    mutationFn: ({ variantId, on }: { variantId: string; on: boolean }) =>
      on
        ? apiRequest("stock-alerts", {
            method: "POST",
            body: JSON.stringify({ productId, variantId }),
          })
        : apiRequest(`stock-alerts/${variantId}`, { method: "DELETE" }),
    // It came back while the page was open: show it as it is now.
    onError: (error) => {
      if (error instanceof ApiError && error.code === "IN_STOCK") router.refresh();
    },
    onSettled: () => client.invalidateQueries({ queryKey: stockAlertsKey }),
  });
  const { mutate } = change;
  const userId = user?.id;
  useEffect(() => {
    if (!userId) return;
    const wanted = sessionStorage.getItem(intentKey);
    if (!wanted?.startsWith(`${productId}:`)) return;
    sessionStorage.removeItem(intentKey);
    mutate({ variantId: wanted.slice(productId.length + 1), on: true });
  }, [userId, productId, mutate]);

  const waiting = Boolean(user && data?.items.some((item) => item.variantId === variantId));
  const toggle = () => {
    if (user) return change.mutate({ variantId, on: !waiting });
    sessionStorage.setItem(intentKey, `${productId}:${variantId}`);
    const back = `/products/${slug}?variant=${variantId}`;
    router.push(`/account?tab=sign-in&next=${encodeURIComponent(back)}`);
  };
  return {
    waiting,
    toggle,
    signedIn: Boolean(user),
    reach: data?.reach,
    pending: change.isPending,
    error: change.isError ? change.error.message : "",
  };
}

type StockAlertState = ReturnType<typeof useStockAlert>;

export function NotifyButton({ alert, className }: { alert: StockAlertState; className?: string }) {
  const Icon = alert.waiting ? BellRing : Bell;
  return (
    <button
      type="button"
      aria-pressed={alert.waiting}
      disabled={alert.pending}
      onClick={alert.toggle}
      className={`inline-flex min-h-12 items-center justify-center gap-2 rounded-lg border px-4 text-sm font-semibold transition-colors disabled:opacity-60 ${
        alert.waiting
          ? "border-emmac-berry bg-emmac-pale text-emmac-berry"
          : "border-emmac-berry bg-emmac-berry text-white hover:bg-emmac-ink"
      } ${className ?? ""}`}
    >
      <Icon size={18} aria-hidden="true" />
      {alert.pending ? "Saving..." : alert.waiting ? "We'll notify you" : "Notify me when back"}
    </button>
  );
}

/** Says where the news will arrive, naming only what the shop can really send. */
export function NotifyDetails({ alert }: { alert: StockAlertState }) {
  if (alert.error)
    return (
      <p role="alert" className="form-error">
        {alert.error}
      </p>
    );
  if (!alert.waiting)
    return (
      <p className="mt-2.5 text-sm text-emmac-muted">
        {alert.signedIn
          ? "We'll tell you as soon as you can buy this again."
          : "Sign in and we'll tell you as soon as you can buy this again."}
      </p>
    );
  const places = [
    "here on the site",
    alert.reach?.email && `by email at ${alert.reach.email}`,
    alert.reach?.sms && `by SMS to ${alert.reach.sms}`,
  ].filter(Boolean);
  return (
    <div role="status" className="mt-2.5 text-sm leading-relaxed text-emmac-muted">
      We&apos;ll tell you {places.join(", ").replace(/, ([^,]*)$/, " and $1")}. Tap the button again
      to cancel.
      {alert.reach?.smsAvailable && !alert.reach.sms && (
        <>
          {" "}
          <Link
            href="/account?tab=notifications"
            className="font-semibold text-emmac-rose underline"
          >
            Get an SMS too
          </Link>
        </>
      )}
    </div>
  );
}
