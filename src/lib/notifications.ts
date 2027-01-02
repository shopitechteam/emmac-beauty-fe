"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/client-api";
import type { AccountUser } from "@/lib/types";

/** Every notification query starts with this, so one call refreshes them all. */
export const notificationsKey = ["notifications"];
export const stockAlertsKey = ["stock-alerts"];
const unreadKey = [...notificationsKey, "unread"];

/** Unread notifications, for the badges. The live stream keeps it current. */
export function useUnreadCount(user?: AccountUser | null) {
  const { data } = useQuery({
    queryKey: unreadKey,
    queryFn: () => apiRequest<{ unread: number }>("notifications/unread-count"),
    enabled: Boolean(user),
    // Covers a browser or network that blocks the live stream.
    refetchInterval: 120_000,
    retry: false,
  });
  return user ? (data?.unread ?? 0) : 0;
}

export function badgeText(count: number) {
  return count > 99 ? "99+" : String(count);
}

export function useMarkRead() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (input: { ids: string[] } | { all: true }) =>
      apiRequest<{ unread: number }>("notifications/read", {
        method: "POST",
        body: JSON.stringify(input),
        // Marking as read usually happens while leaving the page.
        keepalive: true,
      }),
    onSuccess: (data) => {
      client.setQueryData(unreadKey, data);
      void client.invalidateQueries({ queryKey: [...notificationsKey, "list"] });
    },
  });
}
