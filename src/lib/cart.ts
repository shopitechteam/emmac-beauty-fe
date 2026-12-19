import type { Cart } from "./types";

export function cartQuantity(cart: Cart | undefined): number {
  return cart?.lines.reduce((total, line) => total + line.quantity, 0) ?? 0;
}
