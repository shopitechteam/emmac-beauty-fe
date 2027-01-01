"use client";

import { House, ShoppingBag, Sparkles, Store, UserRound } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, useSyncExternalStore } from "react";
import { useShopper } from "@/lib/use-shopper";

const tabs = [
  { href: "/", label: "Home", icon: House, within: [] },
  { href: "/shop", label: "Shop", icon: Store, within: ["/shop/"] },
  { href: "/routine", label: "Routine", icon: Sparkles, within: [] },
  { href: "/cart", label: "Bag", icon: ShoppingBag, within: [] },
  { href: "/account", label: "Profile", icon: UserRound, within: ["/orders/"] },
];

/** Full-screen pages with their own product, bag, payment or receipt controls. */
const hiddenOn = ["/products/", "/cart", "/checkout", "/receipts/"];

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
  const { bagCount, bagLabel } = useShopper();
  if (hiddenOn.some((path) => pathname.startsWith(path))) return null;

  return (
    <nav className="bottom-tabs" aria-label="Quick navigation">
      {tabs.map(({ href, label, icon: Icon }) => {
        const active = href === activeTab;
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
