"use client";

import { House, ShoppingBag, Sparkles, Store, UserRound } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useShopper } from "@/lib/use-shopper";

const tabs = [
  { href: "/", label: "Home", icon: House, within: [] },
  { href: "/shop", label: "Shop", icon: Store, within: ["/shop/"] },
  { href: "/routine", label: "Routine", icon: Sparkles, within: [] },
  { href: "/cart", label: "Bag", icon: ShoppingBag, within: [] },
  { href: "/account", label: "Profile", icon: UserRound, within: ["/orders/"] },
];

/** Pages with dedicated product, payment or receipt controls. */
const hiddenOn = ["/products/", "/checkout", "/receipts/"];

/** App-style navigation for phones; CSS hides it on wider screens. */
export function BottomTabs() {
  const pathname = usePathname();
  const { bagCount, bagLabel } = useShopper();
  if (hiddenOn.some((path) => pathname.startsWith(path))) return null;

  return (
    <nav className="bottom-tabs" aria-label="Quick navigation">
      {tabs.map(({ href, label, icon: Icon, within }) => {
        const active = pathname === href || within.some((path) => pathname.startsWith(path));
        const isBag = href === "/cart";
        return (
          <Link
            key={href}
            href={href}
            className={active ? "active" : undefined}
            aria-current={pathname === href ? "page" : active ? "true" : undefined}
            aria-label={isBag ? bagLabel : undefined}
          >
            <span className="bottom-tab-icon">
              <Icon size={22} strokeWidth={active ? 2.3 : 1.8} aria-hidden="true" />
              {isBag && bagCount > 0 && (
                <span key={bagCount} className="bag-count" aria-hidden="true">
                  {bagCount > 99 ? "99+" : bagCount}
                </span>
              )}
            </span>
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
