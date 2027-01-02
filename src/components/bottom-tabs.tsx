"use client";

import { House, ShoppingBag, Sparkles, Store, UserRound } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, useSyncExternalStore } from "react";
import { badgeText } from "@/lib/notifications";
import { useShopper } from "@/lib/use-shopper";

const tabs = [
  { href: "/", label: "Home", icon: House, within: [] },
  { href: "/shop", label: "Shop", icon: Store, within: ["/shop/"] },
  { href: "/routine", label: "Advisor", icon: Sparkles, within: [] },
  { href: "/cart", label: "Bag", icon: ShoppingBag, within: [] },
  { href: "/account", label: "Profile", icon: UserRound, within: ["/orders/"] },
];

/** Full-screen pages with their own product, bag, payment or receipt controls. */
const hiddenOn = ["/products/", "/checkout", "/receipts/"];

function tabFor(pathname: string) {
  return tabs.find(
    ({ href, within }) => pathname === href || within.some((path) => pathname.startsWith(path)),
  )?.href;
}

/** The tab of the most recent page in this browser history that belongs to one. */
function tabFromHistory() {
  const history = window.navigation;
  if (!history?.currentEntry) return undefined;
  const lastTabPage = history
    .entries()
    .slice(0, history.currentEntry.index + 1)
    .findLast(({ url }) => url && tabFor(new URL(url).pathname));
  return lastTabPage?.url ? tabFor(new URL(lastTabPage.url).pathname) : undefined;
}

function subscribeToHistory(onChange: () => void) {
  const history = window.navigation;
  history?.addEventListener("currententrychange", onChange);
  return () => history?.removeEventListener("currententrychange", onChange);
}

/**
 * The tab to highlight. Pages outside every tab, such as /faq, keep the one
 * they were opened from.
 */
function useActiveTab(pathname: string) {
  const ownTab = tabFor(pathname);
  const historyTab = useSyncExternalStore(subscribeToHistory, tabFromHistory, () => undefined);
  // For browsers without the Navigation API.
  const [lastTab, setLastTab] = useState(ownTab);
  if (ownTab && ownTab !== lastTab) setLastTab(ownTab);
  return ownTab ?? historyTab ?? lastTab;
}

/** App-style navigation for phones; CSS hides it on wider screens. */
export function BottomTabs() {
  const pathname = usePathname();
  const activeTab = useActiveTab(pathname);
  const { bagCount, bagLabel, nothingToCheckOut, unreadCount } = useShopper();
  // The bag's checkout button takes this place once there is something to buy.
  if (pathname === "/cart" && !nothingToCheckOut) return null;
  if (hiddenOn.some((path) => pathname.startsWith(path))) return null;

  return (
    <nav className="bottom-tabs" aria-label="Quick navigation">
      {tabs.map(({ href, label, icon: Icon }) => {
        const active = href === activeTab;
        const isBag = href === "/cart";
        const count = isBag ? bagCount : href === "/account" ? unreadCount : 0;
        return (
          <Link
            key={href}
            href={href}
            className={active ? "active" : undefined}
            aria-current={pathname === href ? "page" : active ? "true" : undefined}
            aria-label={
              isBag ? bagLabel : count ? `${label}, ${count} unread notifications` : undefined
            }
          >
            <span className="bottom-tab-icon">
              <Icon size={22} strokeWidth={active ? 2.3 : 1.8} aria-hidden="true" />
              {count > 0 && (
                <span key={count} className="bag-count" aria-hidden="true">
                  {badgeText(count)}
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
