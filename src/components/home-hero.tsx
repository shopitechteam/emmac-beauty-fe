"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect, useState } from "react";

const slides = [
  {
    eyebrow: "Skin, hair & beauty",
    title: "Your beauty, delivered.",
    description: "Find skincare, makeup and little everyday luxuries that feel entirely your own.",
    image: "/images/skin-shelf.webp",
    alt: "Skincare products arranged on a warm peach background",
    href: "/shop",
    cta: "Shop all beauty",
  },
  {
    eyebrow: "The Emmac edit",
    title: "Make room for colour.",
    description: "Discover the finishing touches that make a routine feel like yours.",
    image: "/images/makeup.jpg",
    alt: "Makeup palette and brushes",
    href: "/shop?category=makeup",
    cta: "Explore makeup",
  },
  {
    eyebrow: "Everyday rituals",
    title: "A little time for you.",
    description: "The cleansers, creams and thoughtful essentials you will reach for again.",
    image: "/images/skincare.jpg",
    alt: "Skincare bottles and serum",
    href: "/shop?category=skincare",
    cta: "Explore skincare",
  },
];

export function HomeHero() {
  const [current, setCurrent] = useState(0);
  const slide = slides[current];

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setInterval(
      () => setCurrent((index) => (index + 1) % slides.length),
      6000,
    );
    return () => window.clearInterval(timer);
  }, []);

  const move = (direction: number) =>
    setCurrent((index) => (index + direction + slides.length) % slides.length);

  return (
    <section
      className="home-hero"
      aria-label="Featured beauty collections"
      aria-roledescription="carousel"
    >
      <div className="home-hero-copy" key={slide.title}>
        <span className="eyebrow">{slide.eyebrow}</span>
        <h1>{slide.title}</h1>
        <p>{slide.description}</p>
        <div className="home-hero-actions">
          <Link href={slide.href} className="button button-dark">
            {slide.cta} <ArrowRight size={17} />
          </Link>
          <Link href="/shop?sort=featured" className="home-text-link">
            Explore the edit
          </Link>
        </div>
        <div className="home-hero-bottom">
          <div className="home-hero-dots" aria-label="Choose a slide">
            {slides.map((item, index) => (
              <button
                key={item.title}
                type="button"
                onClick={() => setCurrent(index)}
                aria-label={`Show slide ${index + 1}`}
                aria-current={index === current ? "true" : undefined}
              />
            ))}
          </div>
          <div className="home-hero-arrows">
            <button type="button" onClick={() => move(-1)} aria-label="Previous slide">
              <ChevronLeft size={18} />
            </button>
            <button type="button" onClick={() => move(1)} aria-label="Next slide">
              <ChevronRight size={18} />
            </button>
          </div>
        </div>
      </div>
      <div className="home-hero-image">
        {slides.map((item, index) => (
          <Image
            key={item.image}
            src={item.image}
            alt={index === current ? item.alt : ""}
            fill
            priority={index === 0}
            sizes="(max-width: 800px) 100vw, 52vw"
            className={index === current ? "is-active" : ""}
            aria-hidden={index !== current}
          />
        ))}
      </div>
    </section>
  );
}
