"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { ReactNode } from "react";

/**
 * Goes back to the page the customer came from on this site, like the phone's
 * own back gesture. Opened from a shared link instead, it goes to `fallback`.
 */
export function BackLink({ fallback, children }: { fallback: string; children: ReactNode }) {
  const router = useRouter();
  return (
    <Link
      href={fallback}
      onClick={(event) => {
        // Moving between pages on this site leaves the referrer empty or on this site;
        // a page opened from WhatsApp or Google has no Emmac page to go back to.
        const referrer = document.referrer;
        const cameFromHere = !referrer || referrer.startsWith(window.location.origin);
        if (cameFromHere && window.history.length > 1) {
          event.preventDefault();
          router.back();
        }
      }}
    >
      {children}
    </Link>
  );
}
