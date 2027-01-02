"use client";

import { type ReactNode, useEffect, useRef } from "react";

/**
 * Product pictures side by side in a row that snaps to one at a time, so a
 * finger swipe moves between them. Arrows and thumbnails move it through `index`.
 */
export function ProductSlides({
  index,
  onIndexChange,
  children,
}: {
  index: number;
  onIndexChange: (index: number) => void;
  children: ReactNode[];
}) {
  const track = useRef<HTMLDivElement>(null);
  const latestIndex = useRef(index);
  /** The slide an arrow or thumbnail is scrolling to; slides passed on the way do not count. */
  const target = useRef<number | null>(null);

  useEffect(() => {
    latestIndex.current = index;
    const row = track.current;
    if (!row) return;
    row.querySelectorAll("video").forEach((video) => {
      if (video.closest("[data-slide]") !== row.children[index]) video.pause();
    });
    if (!row.clientWidth) return;
    // A swipe is already there; an arrow pressed mid-animation still has to turn it round.
    const alreadyShown = Math.round(row.scrollLeft / row.clientWidth) === index;
    if (target.current === null && alreadyShown) return;
    target.current = index;
    row.scrollTo({ left: index * row.clientWidth });
  }, [index]);

  // Stay on the same slide when the phone turns or the enlarged view opens.
  useEffect(() => {
    const row = track.current;
    if (!row) return;
    const observer = new ResizeObserver(() => {
      if (row.clientWidth)
        row.scrollTo({ left: latestIndex.current * row.clientWidth, behavior: "instant" });
    });
    observer.observe(row);
    return () => observer.disconnect();
  }, []);

  const followFinger = () => {
    target.current = null;
  };

  return (
    <div
      ref={track}
      className="flex h-full snap-x snap-mandatory overflow-x-auto overflow-y-hidden overscroll-x-contain scroll-smooth scrollbar-none motion-reduce:scroll-auto [&::-webkit-scrollbar]:hidden"
      onTouchStart={followFinger}
      onWheel={followFinger}
      onScroll={({ currentTarget: row }) => {
        if (!row.clientWidth) return;
        const shown = Math.round(row.scrollLeft / row.clientWidth);
        if (target.current !== null && target.current !== shown) return;
        target.current = null;
        if (shown !== latestIndex.current) onIndexChange(shown);
      }}
    >
      {children.map((child, position) => (
        <div
          key={position}
          data-slide
          className="relative h-full w-full shrink-0 snap-center snap-always"
        >
          {child}
        </div>
      ))}
    </div>
  );
}
