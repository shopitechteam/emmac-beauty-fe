import Link from "next/link";
export default function NotFound() {
  return (
    <div className="empty-state section container">
      <span className="eyebrow">A little detour</span>
      <h1>We couldn’t find that page.</h1>
      <p>There is still so much beauty to explore.</p>
      <Link href="/shop" className="button button-dark">
        Shop the collection
      </Link>
    </div>
  );
}
