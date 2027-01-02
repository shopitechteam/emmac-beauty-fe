import type { Metadata } from "next";
import Link from "next/link";

// Next.js answers with a 404 status and adds noindex on its own.
export const metadata: Metadata = {
  title: "Page not found",
  description: "This page could not be found. Explore skincare, makeup and beauty at Emmac.",
  // Replaces the root layout's "index, follow" so the page never sends mixed signals.
  robots: { index: false, follow: true },
};

const suggestions = [
  { href: "/shop/skincare", label: "Skincare" },
  { href: "/shop/makeup", label: "Makeup" },
  { href: "/routine", label: "Ask the Beauty Advisor" },
  { href: "/faq", label: "Delivery and payment questions" },
];

export default function NotFound() {
  return (
    <div className="empty-state section container">
      <span className="eyebrow">A little detour</span>
      <h1>We couldn’t find that page.</h1>
      <p>It may have moved, or the product may no longer be on our shelf.</p>
      <Link href="/shop" className="button button-dark">
        Shop the collection
      </Link>
      <nav aria-label="Popular pages" className="mt-6">
        <ul className="flex flex-wrap justify-center gap-x-5 gap-y-2 text-sm">
          {suggestions.map((item) => (
            <li key={item.href}>
              <Link href={item.href} className="underlined-link">
                {item.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
