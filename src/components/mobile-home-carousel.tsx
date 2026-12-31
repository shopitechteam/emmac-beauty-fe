"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Pause, Play } from "lucide-react";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";

export type HomeSlide = {
  id: string;
  title: string;
  imageUrl: string;
  ctaLabel: string;
  ctaHref: string;
};

const reducedMotionQuery = "(prefers-reduced-motion: reduce)";

function subscribeToMotionPreference(onChange: () => void) {
  const query = window.matchMedia(reducedMotionQuery);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

function scrollToSlide(track: HTMLDivElement | null, index: number, behavior: ScrollBehavior) {
  if (track) track.scrollTo({ left: index * track.clientWidth, behavior });
}

export function MobileHomeCarousel({ slides }: { slides: HomeSlide[] }) {
  const track = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const [visible, setVisible] = useState(false);
  const [interacting, setInteracting] = useState(false);
  const [playback, setPlayback] = useState<boolean | null>(null);
  const reducedMotion = useSyncExternalStore(
    subscribeToMotionPreference,
    () => window.matchMedia(reducedMotionQuery).matches,
    () => false,
  );
  const playing = playback ?? !reducedMotion;

  useEffect(() => {
    const element = track.current;
    if (!element) return;
    const observer = new IntersectionObserver(
      ([entry]) => setVisible(entry.isIntersecting && entry.intersectionRatio >= 0.5),
      { threshold: [0, 0.5] },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!playing || !visible || interacting || slides.length < 2) return;
    const timer = window.setInterval(() => {
      const element = track.current;
      if (!element || document.hidden || element.contains(document.activeElement)) return;
      const next = (active + 1) % slides.length;
      scrollToSlide(element, next, next === 0 || reducedMotion ? "instant" : "smooth");
    }, 5000);
    return () => window.clearInterval(timer);
  }, [active, interacting, playing, reducedMotion, slides.length, visible]);

  return (
    <section
      className="mobile-home-carousel"
      aria-label="Featured at Emmac"
      aria-roledescription="carousel"
    >
      <h1 className="sr-only">Your beauty essentials, delivered across Kenya.</h1>
      <div
        ref={track}
        className="mobile-home-carousel-track"
        onPointerDown={() => setInteracting(true)}
        onPointerUp={() => setInteracting(false)}
        onPointerCancel={() => setInteracting(false)}
        onPointerLeave={() => setInteracting(false)}
        onScroll={(event) => {
          const element = event.currentTarget;
          const index = Math.round(element.scrollLeft / element.clientWidth);
          if (index >= 0 && index < slides.length) setActive(index);
        }}
      >
        {slides.map((slide, index) => (
          <article
            key={slide.id}
            className="mobile-home-carousel-slide"
            aria-label={`${index + 1} of ${slides.length}`}
            aria-roledescription="slide"
            inert={index !== active}
          >
            <Image
              src={slide.imageUrl}
              alt=""
              fill
              sizes="(max-width: 760px) 100vw, 1px"
              fetchPriority={index === 0 ? "high" : undefined}
            />
            <div className="mobile-home-carousel-copy">
              <h2>{slide.title}</h2>
              <Link href={slide.ctaHref}>
                {slide.ctaLabel} <ArrowRight size={15} aria-hidden="true" />
              </Link>
            </div>
          </article>
        ))}
      </div>
      <div className="mobile-home-carousel-controls">
        <div className="mobile-home-carousel-dots" role="group" aria-label="Choose a slide">
          {slides.map((slide, index) => (
            <button
              key={slide.id}
              type="button"
              aria-label={`Show ${slide.title}`}
              aria-current={index === active ? "true" : undefined}
              onClick={() =>
                scrollToSlide(track.current, index, reducedMotion ? "instant" : "smooth")
              }
            >
              <span aria-hidden="true" />
            </button>
          ))}
        </div>
        <button
          type="button"
          className="mobile-home-carousel-play"
          aria-label={playing ? "Pause slideshow" : "Play slideshow"}
          onClick={() => setPlayback(!playing)}
        >
          {playing ? <Pause size={17} aria-hidden="true" /> : <Play size={17} aria-hidden="true" />}
        </button>
      </div>
    </section>
  );
}
