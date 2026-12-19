import Link from "next/link";
import { Logo } from "@/components/logo";
export function Footer() {
  return (
    <footer className="footer">
      <div className="container footer-grid">
        <div>
          <Link className="logo footer-logo" href="/" aria-label="Emmac Beauty home">
            <Logo />
          </Link>
          <p>
            Your beauty shop in Nyahururu.
            <br />
            Chosen with care, delivered to your door.
          </p>
        </div>
        <div>
          <h3>Explore</h3>
          <Link href="/shop">Shop all</Link>
          <Link href="/shop?category=skincare">Skincare</Link>
          <Link href="/shop?category=makeup">Makeup</Link>
          <Link href="/about">Our story</Link>
        </div>
        <div>
          <h3>Help</h3>
          <Link href="/faq">Questions & answers</Link>
          <Link href="/cart">Your bag</Link>
          <Link href="/account">Your account</Link>
        </div>
        <div className="footer-note">
          <span className="eyebrow">A note from Emmac</span>
          <p>Good beauty feels personal. Find what feels like you.</p>
        </div>
      </div>
      <div className="container footer-bottom">
        <span>© {new Date().getFullYear()} Emmac. All rights reserved.</span>
        <span>Made with care in Nyahururu, Kenya · Prices in KES</span>
      </div>
    </footer>
  );
}
