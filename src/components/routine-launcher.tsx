"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { RoutineChat } from "@/components/routine-chat";
import type { Audience } from "@/lib/routine-advisor";

export function RoutineLauncher({
  audience,
  appearance = "dark",
}: {
  audience?: Audience;
  appearance?: "dark" | "hero";
}) {
  const [open, setOpen] = useState(false);
  const launcher = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const actionClass =
    appearance === "hero"
      ? "inline-flex min-h-12 items-center justify-center gap-2 rounded-lg border border-emmac-berry px-5 py-3 text-sm font-bold text-emmac-berry transition-colors hover:bg-emmac-berry hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emmac-berry"
      : "button button-dark";
  const mobileHref = audience ? `/routine?for=${audience}` : "/routine";

  function close() {
    setOpen(false);
    window.requestAnimationFrame(() => launcher.current?.focus());
  }

  useEffect(() => {
    if (!open) return;
    panel.current?.focus();
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        window.requestAnimationFrame(() => launcher.current?.focus());
      }
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [open]);

  return (
    <>
      <button
        ref={launcher}
        type="button"
        className={`${actionClass} routine-launch-desktop`}
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={open ? "routine-widget" : undefined}
      >
        Find your routine <ArrowRight size={17} aria-hidden />
      </button>
      <Link href={mobileHref} className={`${actionClass} routine-launch-mobile`}>
        Find your routine <ArrowRight size={17} aria-hidden />
      </Link>
      {open && createPortal(
        <div
          ref={panel}
          id="routine-widget"
          className="routine-widget"
          role="dialog"
          aria-label="Find your routine"
          tabIndex={-1}
        >
          <RoutineChat audience={audience} onClose={close} />
        </div>,
        document.body,
      )}
    </>
  );
}
