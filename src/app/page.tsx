import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Heart, PackageCheck, ShieldCheck, Sparkles } from "lucide-react";
import { HomeHero } from "@/components/home-hero";
import { ProductCard } from "@/components/product-card";
import { JsonLd } from "@/components/json-ld";
import { getPublic } from "@/lib/server-api";
import { siteUrl } from "@/lib/site";
import type { Brand, Category, Page, ProductCard as Product } from "@/lib/types";

const fallbackCategories = [
  { id: "skincare", name: "Skincare", slug: "skincare", imageUrl: "/images/skincare.jpg" },
  { id: "makeup", name: "Makeup", slug: "makeup", imageUrl: "/images/makeup.jpg" },
];

function ProductShelf({
  title,
  description,
  href,
  products,
}: {
  title: string;
  description: string;
  href: string;
  products: Product[];
}) {
  if (!products.length) return null;
  return (
    <section className="home-section container" aria-label={title}>
      <div className="home-section-heading">
        <div>
          <h2>{title}</h2>
          <p>{description}</p>
        </div>
        <Link href={href} className="home-text-link">
          View all <ArrowRight size={16} />
        </Link>
      </div>
      <div className="home-product-rail">
        {products.map((product) => (
          <ProductCard key={product.id} product={product} />
        ))}
      </div>
    </section>
  );
}

export default async function Home() {
  const [categoriesResult, brandsResult, arrivalsResult, featuredResult, bestsellersResult] =
    await Promise.all([
      getPublic<Category[]>("categories?level=1"),
      getPublic<Brand[]>("brands"),
      getPublic<Page<Product>>("products?limit=5"),
      getPublic<Page<Product>>("products?featured=true&limit=5"),
      getPublic<Page<Product>>("products?sort=bestselling&limit=5"),
    ]);
  const categories = categoriesResult?.length ? categoriesResult.slice(0, 8) : fallbackCategories;
  const arrivals = arrivalsResult?.items ?? [];
  const featured = featuredResult?.items ?? [];
  const bestsellers = bestsellersResult?.items ?? [];
  const brands = brandsResult?.slice(0, 12) ?? [];
  const hasProducts = arrivals.length || featured.length || bestsellers.length;

  return (
    <>
      <div className="container home-main">
        <HomeHero />
        <section className="home-categories" aria-labelledby="home-categories-heading">
          <div className="home-section-heading">
            <div>
              <span className="eyebrow">Find your favourites</span>
              <h2 id="home-categories-heading">Shop by category</h2>
              <p>From the first step of skincare to the final touch of colour.</p>
            </div>
            <Link href="/shop" className="home-text-link">
              Shop all <ArrowRight size={16} />
            </Link>
          </div>
          <div className="home-category-rail">
            {categories.map((category) => (
              <Link
                href={`/shop?category=${encodeURIComponent(category.slug)}`}
                className="home-category"
                key={category.id}
              >
                <div className="home-category-image">
                  {category.imageUrl ? (
                    <Image
                      src={category.imageUrl}
                      alt=""
                      fill
                      unoptimized
                      sizes="(max-width: 700px) 42vw, 15vw"
                    />
                  ) : (
                    <span aria-hidden>{category.name.slice(0, 1)}</span>
                  )}
                </div>
                <span>{category.name}</span>
              </Link>
            ))}
          </div>
        </section>
      </div>

      <ProductShelf
        title="New arrivals"
        description="Fresh finds for the moments that are yours."
        href="/shop"
        products={arrivals}
      />

      <section className="home-promos container" aria-label="Explore Emmac beauty">
        <Link href="/shop?category=skincare" className="home-promo home-promo-feature">
          <div className="home-promo-photo">
            <Image
              src="/images/skin-shelf.webp"
              alt="Skincare collection"
              fill
              sizes="(max-width: 700px) 100vw, 34vw"
            />
          </div>
          <div className="home-promo-copy">
            <span className="eyebrow">Your daily ritual</span>
            <h2>Meet your skin&apos;s new favourites.</h2>
            <p>Thoughtful essentials for the routines you love.</p>
            <span className="home-text-link">
              Explore skincare <ArrowRight size={16} />
            </span>
          </div>
        </Link>
        <div className="home-promo-stack">
          <Link href="/shop?category=makeup" className="home-promo home-promo-small">
            <span className="eyebrow">A little colour</span>
            <h3>Makeup made for your moments.</h3>
            <span className="home-text-link">
              Shop makeup <ArrowRight size={16} />
            </span>
          </Link>
          <Link href="/about" className="home-promo home-promo-small home-promo-rose">
            <span className="eyebrow">Made for Kenya</span>
            <h3>Beauty that feels like you.</h3>
            <span className="home-text-link">
              Our story <ArrowRight size={16} />
            </span>
          </Link>
        </div>
      </section>

      <ProductShelf
        title="The Emmac edit"
        description="A few lovely things we think you will enjoy."
        href="/shop?sort=featured"
        products={featured}
      />

      {brands.length > 0 && (
        <section className="home-brands container" aria-labelledby="home-brands-heading">
          <span className="eyebrow" id="home-brands-heading">
            Explore our brands
          </span>
          <div>
            {brands.map((brand) => (
              <Link href={`/shop?q=${encodeURIComponent(brand.name)}`} key={brand.id}>
                {brand.name}
              </Link>
            ))}
          </div>
        </section>
      )}

      <ProductShelf
        title="Popular right now"
        description="The beauty finds our shoppers keep coming back to."
        href="/shop?sort=bestselling"
        products={bestsellers}
      />

      {!hasProducts && (
        <div className="container home-empty">
          <Heart size={27} />
          <div>
            <h2>Your new favourites are on their way.</h2>
            <p>
              Our first collection is being prepared with care. Explore the shop and check back
              soon.
            </p>
          </div>
          <Link href="/shop" className="button button-outline">
            Visit the shop <ArrowRight size={16} />
          </Link>
        </div>
      )}

      <section className="home-trust container" aria-labelledby="home-trust-heading">
        <span className="eyebrow">Why Emmac</span>
        <h2 id="home-trust-heading">Beauty shopping, made easier.</h2>
        <p>
          Find what feels good, order with confidence, and enjoy a little more ease in your day.
        </p>
        <div className="home-trust-grid">
          <article>
            <Sparkles size={24} />
            <h3>Thoughtfully selected</h3>
            <p>Browse skincare, makeup and beauty essentials in one place.</p>
          </article>
          <article>
            <PackageCheck size={24} />
            <h3>Across Kenya</h3>
            <p>Choose a delivery option that works for your order at checkout.</p>
          </article>
          <article>
            <ShieldCheck size={24} />
            <h3>Secure checkout</h3>
            <p>Pay with M-Pesa and keep track of your order.</p>
          </article>
        </div>
      </section>

      <section className="home-outro container">
        <div>
          <span className="eyebrow">A little about us</span>
          <h2>
            Beauty should feel like <em>you.</em>
          </h2>
          <p>
            Emmac is a Kenyan beauty destination built around the joy of discovering what works for
            you.
          </p>
          <Link href="/about" className="home-text-link">
            Get to know us <ArrowRight size={16} />
          </Link>
        </div>
        <div>
          <span className="eyebrow">Good to know</span>
          <h2>
            Questions, <em>answered.</em>
          </h2>
          <p>Find clear answers about delivery, payments, and your order.</p>
          <Link href="/faq" className="home-text-link">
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
