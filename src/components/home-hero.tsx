import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { RoutineLauncher } from "@/components/routine-launcher";
import { MobileHomeCarousel, type HomeSlide } from "@/components/mobile-home-carousel";
import "./home-carousel.css";

const mobileSlides: HomeSlide[] = [
  {
    id: "essentials",
    title: "Your beauty essentials",
    imageUrl: "/images/hero.jpg",
    ctaLabel: "Shop all beauty",
    ctaHref: "/shop",
  },
  {
    id: "skincare",
    title: "Skincare for every day",
    imageUrl: "/images/skincare.jpg",
    ctaLabel: "Shop skincare",
    ctaHref: "/shop/skincare",
  },
  {
    id: "makeup",
    title: "Find your makeup favourites",
    imageUrl: "/images/makeup.jpg",
    ctaLabel: "Shop makeup",
    ctaHref: "/shop/makeup",
  },
];

export function HomeHero() {
  const desktop = (
    <section
      className="home-desktop-feature grid overflow-hidden rounded-2xl border border-emmac-line bg-[#f8e3df] lg:min-h-117.5 lg:grid-cols-[52%_48%]"
      aria-labelledby="home-heading"
    >
      <div className="flex flex-col justify-center px-6 py-9 sm:px-10 sm:py-12 lg:px-14 lg:py-14">
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-emmac-rose">
          Emmac · Beauty shopping in Kenya
        </p>
        <h1
          id="home-heading"
          className="mt-4 max-w-152.5 font-emmac-display text-[clamp(2.6rem,4.4vw,4.6rem)] leading-[1.06] tracking-[-0.045em] text-emmac-berry"
        >
          Your beauty essentials, delivered across Kenya.
        </h1>
        <p className="mt-5 max-w-122.5 text-base leading-relaxed text-emmac-ink sm:text-lg">
          Shop skincare, makeup and everyday favourites. See prices in KES, choose your delivery
          option and pay at checkout.
        </p>
        <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-3">
          <Link
            href="/shop"
            className="inline-flex min-h-12 items-center justify-center gap-2 rounded-lg bg-emmac-berry px-6 py-3 text-sm font-bold text-white transition-colors hover:bg-emmac-rose focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emmac-berry"
          >
            Shop all beauty <ArrowRight size={18} aria-hidden="true" />
          </Link>
          <RoutineLauncher appearance="hero" />
          <Link
            href="#how-it-works"
            className=" hidden min-h-11 items-center gap-1.5 text-sm font-semibold text-emmac-berry underline decoration-emmac-pink underline-offset-4 hover:text-emmac-rose"
          >
            How ordering works
          </Link>
        </div>
      </div>
      <div className="relative min-h-62.5 bg-[#f2d2cb] sm:min-h-85 lg:min-h-117.5">
        <Image
          src="/images/hero.jpg"
          alt="Woman holding a skincare jar"
          fill
          preload
          fetchPriority="high"
          sizes="(max-width: 1023px) 100vw, 48vw"
          className="object-cover object-[64%_center]"
        />
      </div>
    </section>
  );
  return (
    <>
      <MobileHomeCarousel slides={mobileSlides} />
      {desktop}
    </>
  );
}
