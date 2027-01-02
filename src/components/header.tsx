"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Menu, Search, ShoppingBag, UserRound, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { badgeText } from "@/lib/notifications";
import { Skeleton } from "@/components/ui/skeleton";
import { useShopper } from "@/lib/use-shopper";
import { Logo } from "@/components/logo";
const links = [
  { href: "/shop", label: "Shop all" },
  { href: "/shop?sort=newest", label: "New arrivals" },
  { href: "/shop/skincare", label: "Skincare" },
  { href: "/shop/makeup", label: "Makeup" },
  { href: "/about", label: "Our story" },
];
export function Header() {
  const [open, setOpen] = useState(false);
  const [searchOpenPath, setSearchOpenPath] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const searchTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pathname = usePathname();
  const isHome = pathname === "/";
  const isShop = pathname === "/shop" || pathname.startsWith("/shop/");
  const searchOpen = searchOpenPath === pathname;
  const router = useRouter();
  const { user, checkingUser, bagCount, bagLabel, unreadCount } = useShopper();
  const accountName = user
    ? [user.firstName, user.lastName].filter(Boolean).join(" ") || user.email.split("@")[0]
    : "Sign in";
  const avatarInitials = user
    ? `${user.firstName?.[0] || ""}${user.lastName?.[0] || ""}`.toUpperCase() ||
      user.email.slice(0, 1).toUpperCase()
    : "";
  useEffect(
    () => () => {
      if (searchTimer.current) clearTimeout(searchTimer.current);
    },
    [],
  );
  useEffect(() => {
    if (searchTimer.current) clearTimeout(searchTimer.current);
    searchTimer.current = null;
  }, [pathname]);

  function navigateToSearch(value: string) {
    const query = value.trim();
    if (!query) return;
    if (searchTimer.current) clearTimeout(searchTimer.current);
    searchTimer.current = null;
    router.push(`/shop?${new URLSearchParams({ q: query })}`);
    setSearchOpenPath(null);
    setSearchQuery("");
  }

  function updateSearch(value: string) {
    setSearchQuery(value);
    if (searchTimer.current) clearTimeout(searchTimer.current);
    searchTimer.current = value.trim() ? setTimeout(() => navigateToSearch(value), 400) : null;
  }

  const searchForm = (
    <form
      className={`search-bar ${isHome ? "nav-search" : "container"}`}
      action="/shop"
      role="search"
      onSubmit={(event) => {
        event.preventDefault();
        navigateToSearch(searchQuery);
      }}
    >
      <Search size={20} aria-hidden="true" />
      <input
        autoFocus={!isHome && searchOpen}
        type="search"
        name="q"
        value={searchQuery}
        onChange={(event) => updateSearch(event.target.value)}
        placeholder="Search products, brands, or categories"
        aria-label="Search products, brands, or categories"
      />
    </form>
  );

  return (
    <>
      <div className="announcement">
        A little more beauty in every day <span aria-hidden>✦</span> Made for your moments
      </div>
      <header className="site-header">
        <div className={`header-inner container${isHome ? " has-home-search" : ""}`}>
          <button
            className="icon-button mobile-only"
            onClick={() => setOpen(!open)}
            aria-label={open ? "Close menu" : "Open menu"}
          >
            {open ? <X size={23} /> : <Menu size={23} />}
          </button>
          <Link href="/" className="logo" aria-label="Emmac Beauty home">
            <Logo />
          </Link>
          {isHome && searchForm}
          <nav className={`main-nav ${open ? "is-open" : ""}`} aria-label="Main navigation">
            {links.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setOpen(false)}
                className={pathname === link.href ? "active" : ""}
              >
                {link.label}
              </Link>
            ))}
          </nav>
          <div className="header-actions">
            {!isHome && !isShop && (
              <button
                className="icon-button"
                onClick={() => {
                  if (searchTimer.current) clearTimeout(searchTimer.current);
                  searchTimer.current = null;
                  setSearchOpenPath(searchOpen ? null : pathname);
                }}
                aria-label={searchOpen ? "Close search" : "Search products"}
              >
                {searchOpen ? <X size={21} /> : <Search size={21} />}
              </button>
            )}
            <Link
              className="account-link"
              href="/account"
              aria-label={
                user
                  ? `Your account, ${accountName}${unreadCount ? `, ${unreadCount} unread notifications` : ""}`
                  : "Sign in"
              }
              title={accountName}
            >
              <span className="account-avatar relative" aria-hidden="true">
                {user ? avatarInitials : <UserRound size={19} />}
                {unreadCount > 0 && (
                  <span key={unreadCount} className="bag-count">
                    {badgeText(unreadCount)}
                  </span>
                )}
              </span>
              <span className="account-name">
                <Skeleton loading={checkingUser} label="">
                  <span>{accountName}</span>
                </Skeleton>
              </span>
            </Link>
            <Link
              className="icon-button bag-icon"
              href="/cart"
              data-bag-target
              aria-label={bagLabel}
            >
              <ShoppingBag size={21} />
              {bagCount > 0 && (
                <span key={bagCount} className="bag-count" aria-hidden="true">
                  {bagCount > 99 ? "99+" : bagCount}
                </span>
              )}
            </Link>
          </div>
        </div>
        {!isHome && !isShop && searchOpen && (
          <div className="header-search-shell">{searchForm}</div>
        )}
      </header>
    </>
  );
}
