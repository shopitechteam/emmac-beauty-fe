"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { Menu, Search, ShoppingBag, UserRound, X } from "lucide-react";
import { useState } from "react";
import { apiRequest } from "@/lib/client-api";
import { cartQuantity } from "@/lib/cart";
import type { Cart } from "@/lib/types";
import { Logo } from "@/components/logo";
const links = [
  { href: "/shop", label: "Shop all" },
  { href: "/shop?sort=newest", label: "New arrivals" },
  { href: "/shop?category=skincare", label: "Skincare" },
  { href: "/shop?category=makeup", label: "Makeup" },
  { href: "/about", label: "Our story" },
];
export function Header() {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState(false);
  const pathname = usePathname();
  const { data: cart } = useQuery({ queryKey: ["cart"], queryFn: () => apiRequest<Cart>("cart") });
  const bagCount = cartQuantity(cart);
  return (
    <>
      <div className="announcement">
        A little more beauty in every day <span aria-hidden>✦</span> Made for your moments
      </div>
      <header className="site-header">
        <div className="header-inner container">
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
            <button
              className="icon-button"
              onClick={() => setSearch(!search)}
              aria-label="Search products"
            >
              <Search size={21} />
            </button>
            <Link className="icon-button hide-mobile" href="/account" aria-label="Your account">
              <UserRound size={21} />
            </Link>
            <Link
              className="icon-button bag-icon"
              href="/cart"
              data-bag-target
              aria-label={
                bagCount > 0
                  ? `Shopping bag, ${bagCount} ${bagCount === 1 ? "item" : "items"}`
                  : "Shopping bag, empty"
              }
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
        {search && (
          <form className="search-bar container" action="/shop" onSubmit={() => setSearch(false)}>
            <Search size={20} />
            <input
              autoFocus
              name="q"
              placeholder="Search skincare, makeup, brands..."
              aria-label="Search products"
            />
            <button className="text-button" type="submit">
              Search
            </button>
          </form>
        )}
      </header>
    </>
  );
}
