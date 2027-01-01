"use client";

import { ChevronLeft } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { returnTo } from "@/lib/history";

export function MobileAppBar({
  title,
  titleAs: Title = "h1",
  backHref,
  onBack,
  backLabel = "Back",
  backToParent = false,
  backWithin,
  endAction,
}: {
  title: string;
  titleAs?: "h1" | "p";
  backLabel?: string;
  endAction?: ReactNode;
} & (
  | {
      backHref: string;
      /** Go back only to backHref itself, not to whichever page came before. */
      backToParent?: boolean;
      /** Go back only to the last page at or under this path, such as /shop. */
      backWithin?: string;
      onBack?: never;
    }
  | { onBack: () => void; backHref?: never; backToParent?: never; backWithin?: never }
)) {
  const backClass =
    "grid size-11 place-items-center rounded-full text-emmac-berry active:bg-emmac-pale";
  const backIcon = <ChevronLeft size={25} aria-hidden="true" />;

  return (
    <header className="mobile-app-bar">
      {backHref === undefined ? (
        <button type="button" onClick={onBack} aria-label={backLabel} className={backClass}>
          {backIcon}
        </button>
      ) : (
        <Link
          href={backHref}
          replace
          aria-label={backLabel}
          className={backClass}
          onNavigate={(event) => {
            const returned = returnTo((url) => {
              if (backWithin)
                return url.pathname === backWithin || url.pathname.startsWith(`${backWithin}/`);
              if (backToParent) return url.pathname + url.search === backHref;
              return url.pathname !== window.location.pathname;
            });
            if (returned) event.preventDefault();
          }}
        >
          {backIcon}
        </Link>
      )}
      <Title className="col-start-2 row-start-1 truncate text-center font-emmac-body text-[17px] font-semibold tracking-normal text-emmac-ink">
        {title}
      </Title>
      {endAction && <div className="col-start-3 row-start-1">{endAction}</div>}
    </header>
  );
}
