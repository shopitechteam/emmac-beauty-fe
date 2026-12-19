import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Heart, PackageCheck, ShieldCheck, Sparkles } from "lucide-react";
import { ProductCard } from "@/components/product-card";
import { JsonLd } from "@/components/json-ld";
import { getPublic } from "@/lib/server-api";
import { siteUrl } from "@/lib/site";
import type { Page, ProductCard as Product } from "@/lib/types";
export default async function Home() {
  const featured = await getPublic<Page<Product>>("products?featured=true&limit=4");
  return (
    <>
      <section className="hero">
        <div className="hero-copy">
          <div className="hero-copy-inner">
            <span className="eyebrow">Beauty, the Emmac way</span>
            <h1>
              A softer kind
              <br />
              of <em>beautiful.</em>
            </h1>
            <p>
              Everyday rituals, little luxuries, and beauty that feels entirely your own. Discover
              your next favourite, right here in Kenya.
            </p>
            <Link href="/shop" className="button button-dark">
              Explore the collection <ArrowRight size={17} />
            </Link>
            <div className="hero-small">Curated with care · Delivered across Kenya</div>
          </div>
        </div>
        <div className="hero-photo">
          <Image
            src="/images/hero.jpg"
            alt="Woman holding skincare in a warm pink studio"
            fill
            priority
            sizes="(max-width: 760px) 100vw, 55vw"
          />
        </div>
      </section>
      <div className="benefit-bar container">
        <span>
          <Sparkles size={20} /> Beauty worth the moment
        </span>
        <span>
          <PackageCheck size={20} /> Delivery across Kenya
        </span>
        <span>
          <ShieldCheck size={20} /> Secure checkout
        </span>
      </div>
      <section className="section container" aria-labelledby="discover-heading">
        <div className="section-heading">
          <div>
            <span className="eyebrow">Find your feel-good</span>
            <h2 id="discover-heading">
              A ritual for <em>every mood.</em>
            </h2>
          </div>
          <p>From the first step of skincare to the final touch of colour.</p>
        </div>
        <div className="category-grid">
          <Link href="/shop?category=skincare" className="category-card">
            <div className="category-image">
              <Image
                src="/images/skincare.jpg"
                alt="Skincare bottles and serum"
                fill
                sizes="(max-width: 700px) 100vw, 50vw"
              />
            </div>
            <div className="category-copy">
              <div>
                <span>01 / The daily ritual</span>
                <h3>Skincare</h3>
              </div>
              <ArrowRight size={22} />
            </div>
          </Link>
          <Link href="/shop?category=makeup" className="category-card">
            <div className="category-image">
              <Image
                src="/images/makeup.jpg"
                alt="Makeup palette and brushes"
                fill
                sizes="(max-width: 700px) 100vw, 50vw"
              />
            </div>
            <div className="category-copy">
              <div>
                <span>02 / Your finishing touch</span>
                <h3>Makeup</h3>
              </div>
              <ArrowRight size={22} />
            </div>
          </Link>
        </div>
      </section>
      <section className="section featured-section">
        <div className="container">
          <div className="section-heading">
            <div>
              <span className="eyebrow">The Emmac edit</span>
              <h2>
                Find something <em>lovely.</em>
              </h2>
            </div>
            <Link href="/shop" className="underlined-link">
              Shop all beauty <ArrowRight size={16} />
            </Link>
          </div>
          {featured?.items?.length ? (
            <div className="product-grid">
              {featured.items.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          ) : (
            <div className="collection-prompt">
              <Heart size={25} />
              <div>
                <h3>Your new favourites are on their way.</h3>
                <p>
                  Our first collection is being prepared with care. Explore the store and come back
                  soon.
                </p>
              </div>
              <Link href="/shop" className="button button-outline">
                Visit the shop <ArrowRight size={16} />
              </Link>
            </div>
          )}
        </div>
      </section>
      <section className="story-band">
        <div className="container story-inner">
          <div className="story-mark" aria-hidden>
            e<span>.</span>
          </div>
          <div>
            <span className="eyebrow">A little about us</span>
            <h2>
              Beauty should feel like <em>you.</em>
            </h2>
            <p>
              Emmac is a Kenyan beauty destination built around the joy of finding what works for
              you. No rules, no rush, just room to discover.
            </p>
            <Link href="/about" className="underlined-link">
              Get to know us <ArrowRight size={16} />
            </Link>
          </div>
        </div>
      </section>
      <section className="section container faq-teaser">
        <div>
          <span className="eyebrow">Good to know</span>
          <h2>
            Questions, <em>answered.</em>
          </h2>
        </div>
        <div className="faq-teaser-copy">
          <p>
            Shopping beauty should feel easy. Find clear answers about delivery, payments, and your
            order.
          </p>
          <Link className="button button-dark" href="/faq">
            Read our FAQs <ArrowRight size={16} />
          </Link>
        </div>
      </section>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "WebSite",
          name: "Emmac",
          url: siteUrl,
          potentialAction: {
            "@type": "SearchAction",
            target: `${siteUrl}/shop?q={search_term_string}`,
            "query-input": "required name=search_term_string",
          },
        }}
      />
    </>
  );
}
