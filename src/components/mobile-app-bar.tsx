"use client";

import { ChevronLeft } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

export function MobileAppBar({
  title,
  titleAs: Title = "h1",
  backHref,
  onBack,
  backLabel = "Back",
  backToParent = false,
  endAction,
}: {
  title: string;
  titleAs?: "h1" | "p";
  backLabel?: string;
  endAction?: ReactNode;
} & (
  | { backHref: string; backToParent?: boolean; onBack?: never }
  | { onBack: () => void; backHref?: never; backToParent?: never }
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
            const history = window.navigation;
            if (!history?.currentEntry) return;

            const previousPage = history
              .entries()
              .slice(0, history.currentEntry.index)
              .findLast(({ url }) => {
                if (!url) return false;
                const page = new URL(url);
                return backToParent
                  ? page.pathname + page.search === backHref
                  : page.pathname !== window.location.pathname;
              });

            if (previousPage) {
              event.preventDefault();
              history.traverseTo(previousPage.key);
            }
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
