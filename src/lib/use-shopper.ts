"use client";

import { useQuery } from "@tanstack/react-query";
import { cartQuantity } from "@/lib/cart";
import { apiRequest, getSession } from "@/lib/client-api";
import { useUnreadCount } from "@/lib/notifications";
import type { AccountUser, Cart } from "@/lib/types";

/** The bag and notification counts and signed-in customer, shared by the header and the phone tab bar. */
export function useShopper() {
  const { data: cart, isError: bagFailed } = useQuery({
    queryKey: ["cart"],
    queryFn: () => apiRequest<Cart>("cart"),
  });
  const { data: user, isPending: checkingUser } = useQuery({
    queryKey: ["me"],
    queryFn: () => getSession<AccountUser | null>(),
    retry: false,
  });
  const unreadCount = useUnreadCount(user);
  const bagCount = cartQuantity(cart);
  /** The bag page then shows a message instead of items and a checkout button. */
  const nothingToCheckOut = bagFailed || cart?.lines.length === 0;
  const bagLabel =
    bagCount > 0
      ? `Shopping bag, ${bagCount} ${bagCount === 1 ? "item" : "items"}`
      : "Shopping bag, empty";
  return { user, checkingUser, bagCount, bagLabel, nothingToCheckOut, unreadCount };
}
