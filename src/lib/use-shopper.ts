"use client";

import { useQuery } from "@tanstack/react-query";
import { cartQuantity } from "@/lib/cart";
import { apiRequest, getSession } from "@/lib/client-api";
import type { AccountUser, Cart } from "@/lib/types";

/** The bag count and signed-in customer, shared by the header and the phone tab bar. */
export function useShopper() {
  const { data: cart } = useQuery({ queryKey: ["cart"], queryFn: () => apiRequest<Cart>("cart") });
  const { data: user } = useQuery({
    queryKey: ["me"],
    queryFn: () => getSession<AccountUser | null>(),
    retry: false,
  });
  const bagCount = cartQuantity(cart);
  const bagLabel =
    bagCount > 0
      ? `Shopping bag, ${bagCount} ${bagCount === 1 ? "item" : "items"}`
      : "Shopping bag, empty";
  return { user, bagCount, bagLabel };
}
