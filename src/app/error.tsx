"use client";

import Link from "next/link";
import { useEffect } from "react";

/**
 * Shown when a page fails to render, for example while the catalogue API is
 * down. The response is a 500, which search engines treat as temporary, so
 * products are not dropped from the index the way a 404 would drop them.
 */
export default function Error({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <div className="empty-state section container">
      <span className="eyebrow">Just a moment</span>
      <h1>This page is taking a little longer.</h1>
      <p>Something went wrong on our side. Please try again in a moment.</p>
      <div className="flex flex-wrap justify-center gap-3">
        <button type="button" className="button button-dark" onClick={() => retry()}>
          Try again
        </button>
        <Link href="/" className="button button-outline">
          Back to home
        </Link>
      </div>
    </div>
  );
}
