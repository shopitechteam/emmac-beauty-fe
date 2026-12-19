import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
export const metadata: Metadata = {
  title: "Our story",
  description:
    "Meet Emmac, a Kenyan beauty destination for everyday rituals, self-expression and thoughtful discovery.",
  alternates: { canonical: "/about" },
};
export default function AboutPage() {
  return (
    <>
      <div className="page-intro">
        <div className="container">
          <span className="eyebrow">Our story</span>
          <h1>
            Beauty that feels <em>like you.</em>
          </h1>
          <p>A little more joy in the everyday.</p>
        </div>
      </div>
      <section className="container about-layout section">
        <div className="about-image">
          <Image
            src="/images/hero.jpg"
            alt="Emmac beauty editorial"
            fill
            sizes="(max-width: 800px) 100vw, 50vw"
          />
        </div>
        <div>
          <span className="eyebrow">Hello, we’re Emmac</span>
          <h2>
            Come as you <em>are.</em>
          </h2>
          <p>
            We believe the best kind of beauty makes room for you. The way you care for your skin,
            the colour you reach for, the small ritual that changes your day — it all belongs.
          </p>
          <p>
            Emmac is a beauty and cosmetics store made for shoppers in Kenya. We’re building a space
            to discover what you love, shop with ease, and feel good doing it.
          </p>
          <Link href="/shop" className="button button-dark">
            Explore beauty <ArrowRight size={17} />
          </Link>
        </div>
      </section>
    </>
  );
}
