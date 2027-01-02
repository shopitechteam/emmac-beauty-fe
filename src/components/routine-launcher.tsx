"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { ArrowRight, Sparkles, X } from "lucide-react";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import type { Audience } from "@/lib/routine-advisor";

const RoutineChat = dynamic(
  () => import("@/components/routine-chat").then((module) => module.RoutineChat),
  {
    loading: () => (
      <p className="routine-widget-loading" role="status">
        Opening Beauty Advisor…
      </p>
    ),
  },
);

type Launcher = { trigger: HTMLButtonElement; audience?: Audience };

const WidgetContext = createContext<{
  dialogId: string;
  open: boolean;
  launch: (launcher: Launcher) => void;
} | null>(null);

export function RoutineWidgetProvider({ children }: { children: ReactNode }) {
  const [active, setActive] = useState<Launcher | null>(null);
  const [overFooter, setOverFooter] = useState(false);
  const launcher = useRef<HTMLButtonElement>(null);
  const dialogId = useId();
  const panel = useRef<HTMLDivElement>(null);
  const open = active !== null;

  const close = useCallback(() => {
    setActive(null);
    window.requestAnimationFrame(() => active?.trigger.focus({ preventScroll: true }));
  }, [active]);

  useEffect(() => {
    const button = launcher.current;
    const footer = document.querySelector("footer.footer");
    if (!button || !footer) return;

    let frame: number | undefined;
    let overFooter = false;
    const checkPosition = () => {
      frame = undefined;
      const control = button.getBoundingClientRect();
      const backdrop = footer.getBoundingClientRect();
      const center = control.top + control.height / 2;
      const overlaps = control.height > 0 && center >= backdrop.top && center < backdrop.bottom;
      if (overlaps !== overFooter) {
        overFooter = overlaps;
        setOverFooter(overlaps);
      }
    };
    const scheduleCheck = () => {
      frame ??= window.requestAnimationFrame(checkPosition);
    };

    const resize = new ResizeObserver(scheduleCheck);
    resize.observe(document.body);
    resize.observe(footer);
    resize.observe(button);
    window.addEventListener("scroll", scheduleCheck, { passive: true });
    window.addEventListener("resize", scheduleCheck);
    scheduleCheck();
    return () => {
      if (frame !== undefined) window.cancelAnimationFrame(frame);
      resize.disconnect();
      window.removeEventListener("scroll", scheduleCheck);
      window.removeEventListener("resize", scheduleCheck);
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    panel.current?.focus({ preventScroll: true });
    const desktop = window.matchMedia("(min-width: 761px)");
    const onResize = (event: MediaQueryListEvent) => {
      if (!event.matches) setActive(null);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !event.defaultPrevented) close();
    };
    desktop.addEventListener("change", onResize);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      desktop.removeEventListener("change", onResize);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open, close]);

  return (
    <WidgetContext.Provider value={{ dialogId, open, launch: setActive }}>
      {children}
      <button
        ref={launcher}
        type="button"
        className="routine-launch-float"
        data-over-footer={overFooter || undefined}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={open ? dialogId : undefined}
        onClick={(event) => setActive(open ? null : { trigger: event.currentTarget })}
      >
        <span className="routine-launch-icon">
          {open ? <X size={19} aria-hidden /> : <Sparkles size={19} aria-hidden />}
        </span>
        Beauty Advisor
      </button>
      {active &&
        createPortal(
          <div
            ref={panel}
            id={dialogId}
            className="routine-widget"
            role="dialog"
            aria-label="Emmac Beauty Advisor"
            tabIndex={-1}
          >
            <RoutineChat audience={active.audience} onClose={close} />
          </div>,
          document.body,
        )}
    </WidgetContext.Provider>
  );
}

export function RoutineLauncher({
  audience,
  appearance = "dark",
}: {
  audience?: Audience;
  appearance?: "dark" | "hero";
}) {
  const widget = useContext(WidgetContext);
  const actionClass =
    appearance === "hero"
      ? "inline-flex min-h-12 items-center justify-center gap-2 rounded-lg border border-emmac-berry px-5 py-3 text-sm font-bold text-emmac-berry transition-colors hover:bg-emmac-berry hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emmac-berry"
      : "button button-dark";
  const mobileHref = audience ? `/routine?for=${audience}` : "/routine";

  return (
    <>
      <button
        type="button"
        className={`${actionClass} routine-launch-desktop`}
        onClick={(event) => widget?.launch({ trigger: event.currentTarget, audience })}
        aria-haspopup="dialog"
        aria-expanded={widget?.open ?? false}
        aria-controls={widget?.open ? widget.dialogId : undefined}
      >
        Ask the Beauty Advisor <ArrowRight size={17} aria-hidden />
      </button>
      <Link href={mobileHref} className={`${actionClass} routine-launch-mobile`}>
        Ask the Beauty Advisor <ArrowRight size={17} aria-hidden />
      </Link>
    </>
  );
}
