"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Logo } from "@/components/logo";
import { business } from "@/lib/site";
export function Footer() {
  const isHome = usePathname() === "/";
  return (
    <footer className={isHome ? "footer" : "footer footer-desktop-only"}>
      <div className="container footer-grid">
        <div>
          <Link className="logo footer-logo" href="/" aria-label="Emmac Beauty home">
            <Logo />
          </Link>
          <p>
            Your beauty shop in {business.locality}.
            <br />
            Chosen with care, delivered to your door.
          </p>
          <address className="not-italic">
            <p>
              Emmac Beauty
              <br />
              {business.streetAddress}, {business.locality}, {business.countryName}
              <br />
              Open {business.openingHours.label}
            </p>
          </address>
        </div>
        <div>
          <h2>Explore</h2>
          <Link href="/shop">Shop all</Link>
          <Link href="/shop/skincare">Skincare</Link>
          <Link href="/shop/makeup">Makeup</Link>
          <Link href="/routine">Find your routine</Link>
          <Link href="/about">Our story</Link>
        </div>
        <div>
          <h2>Help</h2>
          <Link href="/faq">Questions & answers</Link>
          <Link href="/cart" rel="nofollow">
            Your bag
          </Link>
          <Link href="/account" rel="nofollow">
            Your account
          </Link>
        </div>
        <div className="footer-note">
          <span className="eyebrow">A note from Emmac</span>
          <p>Good beauty feels personal. Find what feels like you.</p>
        </div>
      </div>
      <div className="container footer-bottom">
        <span>© {new Date().getFullYear()} Emmac Beauty. All rights reserved.</span>
        <span>Made with care in {business.locality}, Kenya · Prices in KES</span>
      </div>
    </footer>
  );
}
