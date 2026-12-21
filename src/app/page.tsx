import Image from "next/image";
import Link from "next/link";
import { ArrowRight, CircleHelp, MapPin, ShoppingBag, Smartphone } from "lucide-react";
import { HomeHero } from "@/components/home-hero";
import { HomeShelf, type Shelf } from "@/components/home-shelf";
import { ProductCard } from "@/components/product-card";
import { JsonLd } from "@/components/json-ld";
import { getPublic } from "@/lib/server-api";
import { siteUrl } from "@/lib/site";
import type { CatalogFacets, Category, Page, ProductCard as Product } from "@/lib/types";

const fallbackCategories: Category[] = [
  { id: "skincare", name: "Skincare", slug: "skincare", imageUrl: "/images/skincare.jpg" },
  { id: "makeup", name: "Makeup", slug: "makeup", imageUrl: "/images/makeup.jpg" },
];

const fallbackImages: Record<string, string> = {
  skincare: "/images/skincare.jpg",
  makeup: "/images/makeup.jpg",
};

export default async function Home() {
  const [categoriesResult, facets, productsResult, shelvesResult] = await Promise.all([
    getPublic<Category[]>("categories?level=1"),
    getPublic<CatalogFacets>("products/facets"),
    getPublic<Page<Product>>("products?sort=newest&limit=4"),
    // New arrivals, trending, bestsellers, on sale…: the shelves staff arrange in the admin.
    getPublic<Shelf[]>("collections?limit=12"),
  ]);

  const categoryDetails = new Map(categoriesResult?.map((category) => [category.slug, category]));
  const categoryCounts = new Map(
    facets?.categories
      .filter((category) => category.level === 1 && category.count > 0)
      .map((category) => [category.slug, category.count]),
  );
  const categories: Category[] = facets
    ? facets.categories
        .filter((category) => category.level === 1 && category.count > 0)
        .map((category) => ({
          ...categoryDetails.get(category.slug),
          id: category.id,
          name: category.name,
          slug: category.slug,
          imageUrl: categoryDetails.get(category.slug)?.imageUrl || fallbackImages[category.slug],
        }))
    : categoriesResult?.length
      ? categoriesResult
      : fallbackCategories;
  categories.sort((a, b) => {
    const priority = ["skincare", "makeup"];
    const first = priority.indexOf(a.slug);
    const second = priority.indexOf(b.slug);
    return (
      (first < 0 ? priority.length : first) - (second < 0 ? priority.length : second) ||
      (categoryCounts.get(b.slug) ?? 0) - (categoryCounts.get(a.slug) ?? 0) ||
      a.name.localeCompare(b.name)
    );
  });
  const products = productsResult?.items ?? [];
  const shelves = (shelvesResult ?? []).filter((shelf) => shelf.products?.length > 0);
  // The home shelves (new arrivals, trending…) are hidden for now. Set to false to show them.
  const shelvesHidden = true;

  return (
    <>
      <div className="container pb-16 pt-5 sm:pt-7 lg:pb-24">
        <HomeHero />

        <section
          aria-label="Shopping at Emmac"
          className="mt-4 grid grid-cols-2 gap-2.5 md:grid-cols-3 md:gap-3"
        >
          <div className="flex items-center gap-3 rounded-xl border border-emmac-line bg-emmac-paper px-3.5 py-3.5 sm:px-5">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-emmac-pale text-emmac-rose">
              <ShoppingBag size={18} aria-hidden="true" />
            </span>
            <div>
              <p className="text-sm font-bold leading-tight text-emmac-ink">Prices in KES</p>
              <p className="mt-0.5 text-xs leading-snug text-emmac-muted">Know what you pay</p>
            </div>
          </div>
          <div className="flex items-center gap-3 rounded-xl border border-emmac-line bg-emmac-paper px-3.5 py-3.5 sm:px-5">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-emmac-pale text-emmac-rose">
              <MapPin size={18} aria-hidden="true" />
            </span>
            <div>
              <p className="text-sm font-bold leading-tight text-emmac-ink">
                Delivery across Kenya
              </p>
              <p className="mt-0.5 text-xs leading-snug text-emmac-muted">Options at checkout</p>
            </div>
          </div>
          <div className="col-span-2 flex items-center gap-3 rounded-xl border border-emmac-line bg-emmac-paper px-3.5 py-3.5 sm:px-5 md:col-span-1">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-emmac-pale text-emmac-rose">
              <Smartphone size={18} aria-hidden="true" />
            </span>
            <div>
              <p className="text-sm font-bold leading-tight text-emmac-ink">Easy payment</p>
              <p className="mt-0.5 text-xs leading-snug text-emmac-muted">
                M-Pesa, or pay when you pick up
              </p>
            </div>
          </div>
        </section>

        {categories.length > 0 && (
          <section className="mt-14 sm:mt-18" aria-labelledby="home-categories-heading">
            <div className="mb-5 flex flex-wrap items-end justify-between gap-3 sm:mb-6">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-emmac-rose">
                  Find what you love
                </p>
                <h2
                  id="home-categories-heading"
                  className="mt-1 font-emmac-display text-[clamp(1.8rem,2.8vw,2.4rem)] leading-tight text-emmac-berry"
                >
                  Shop by category
                </h2>
                <p className="mt-1.5 text-sm text-emmac-muted sm:text-base">
                  Start with the beauty essentials you need today.
                </p>
              </div>
              <Link
                href="/shop"
                className="inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-emmac-rose hover:text-emmac-berry"
              >
                View all products <ArrowRight size={16} aria-hidden="true" />
              </Link>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
              {categories.slice(0, 8).map((category) => {
                const count = categoryCounts.get(category.slug);
                return (
                  <Link
                    key={category.id}
                    href={`/shop?category=${encodeURIComponent(category.slug)}`}
                    className="group overflow-hidden rounded-xl border border-emmac-line bg-emmac-paper transition-[border-color,box-shadow] hover:border-emmac-pink hover:shadow-[0_8px_22px_#6b263e12] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emmac-rose"
                  >
                    <div className="relative aspect-3/2 overflow-hidden bg-emmac-pale">
                      {category.imageUrl ? (
                        <Image
                          src={category.imageUrl}
                          alt=""
                          fill
                          unoptimized
                          sizes="(max-width: 640px) 45vw, (max-width: 1024px) 30vw, 23vw"
                          className="object-cover transition-transform duration-300 group-hover:scale-[1.04]"
                        />
                      ) : (
                        <span
                          className="flex h-full items-center justify-center font-emmac-display text-5xl text-emmac-rose"
                          aria-hidden="true"
                        >
                          {category.name.slice(0, 1)}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center justify-between gap-2 px-3.5 py-3 sm:px-4">
                      <div className="min-w-0">
                        <h3 className="text-sm font-semibold leading-snug text-emmac-ink sm:text-lg">
                          {category.name}
                        </h3>
                        {count !== undefined && (
                          <p className="mt-0.5 text-xs text-emmac-muted">
                            {count} {count === 1 ? "product" : "products"}
                          </p>
                        )}
                      </div>
                      <ArrowRight
                        size={18}
                        className="shrink-0 text-emmac-rose transition-transform group-hover:translate-x-0.5"
                        aria-hidden="true"
                      />
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>
        )}

        {shelves.map((shelf) => (
          <HomeShelf key={shelf.id} shelf={shelf} hidden={shelvesHidden} />
        ))}

        {/* While the shelves are hidden, or there are none, show the newest products. */}
        {(shelvesHidden || shelves.length === 0) && (
          <section className="mt-14 sm:mt-18" aria-labelledby="home-products-heading">
            <div className="mb-5 flex flex-wrap items-end justify-between gap-3 sm:mb-6">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-emmac-rose">
                  Browse the collection
                </p>
                <h2
                  id="home-products-heading"
                  className="mt-1 font-emmac-display text-[clamp(1.8rem,2.8vw,2.4rem)] leading-tight text-emmac-berry"
                >
                  Fresh in the shop
                </h2>
                <p className="mt-1.5 text-sm text-emmac-muted sm:text-base">
                  Take a closer look at our latest beauty finds.
                </p>
              </div>
              <Link
                href="/shop"
                className="inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-emmac-rose hover:text-emmac-berry"
              >
                Shop all <ArrowRight size={16} aria-hidden="true" />
              </Link>
            </div>
            {products.length > 0 ? (
              <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
                {products.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-emmac-line bg-emmac-paper p-6 sm:p-8">
                <div>
                  <h3 className="font-emmac-display text-2xl text-emmac-berry">
                    Our collection is coming together.
                  </h3>
                  <p className="mt-2 text-sm text-emmac-muted">
                    Explore the shop as new beauty essentials arrive.
                  </p>
                </div>
                <Link
                  href="/shop"
                  className="inline-flex items-center gap-2 text-sm font-semibold text-emmac-rose"
                >
                  Visit the shop <ArrowRight size={16} aria-hidden="true" />
                </Link>
              </div>
            )}
          </section>
        )}

        <section
          id="how-it-works"
          className="mt-16 scroll-mt-24 rounded-2xl border border-emmac-line bg-emmac-pale px-5 py-9 sm:px-9 sm:py-11 lg:mt-20 lg:px-12"
          aria-labelledby="home-how-heading"
        >
          <div className="max-w-xl">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-emmac-rose">
              A simple way to shop
            </p>
            <h2
              id="home-how-heading"
              className="mt-1 font-emmac-display text-[clamp(1.8rem,2.8vw,2.4rem)] leading-tight text-emmac-berry"
            >
              How ordering with Emmac works
            </h2>
            <p className="mt-2 text-sm text-emmac-muted sm:text-base">
              From finding your next favourite to receiving it at your door.
            </p>
          </div>
          <div className="mt-7 grid gap-3 md:grid-cols-3 md:gap-4">
            <article className="rounded-xl border border-emmac-line bg-emmac-paper p-5 sm:p-6">
              <span className="flex size-10 items-center justify-center rounded-full bg-emmac-berry text-sm font-bold text-white">
                01
              </span>
              <h3 className="mt-4 text-lg font-semibold text-emmac-ink">Choose your products</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-emmac-muted">
                Browse skincare, makeup and daily essentials, with every price shown in KES.
              </p>
            </article>
            <article className="rounded-xl border border-emmac-line bg-emmac-paper p-5 sm:p-6">
              <span className="flex size-10 items-center justify-center rounded-full bg-emmac-berry text-sm font-bold text-white">
                02
              </span>
              <h3 className="mt-4 text-lg font-semibold text-emmac-ink">Select delivery</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-emmac-muted">
                Enter your address and review the available delivery choices and fees before you
                order.
              </p>
            </article>
            <article className="rounded-xl border border-emmac-line bg-emmac-paper p-5 sm:p-6">
              <span className="flex size-10 items-center justify-center rounded-full bg-emmac-berry text-sm font-bold text-white">
                03
              </span>
              <h3 className="mt-4 text-lg font-semibold text-emmac-ink">Pay at checkout</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-emmac-muted">
                Pay with M-Pesa on your phone, or choose pickup and pay at our shop.
              </p>
            </article>
          </div>
          <div className="mt-6 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-emmac-ink">
            <CircleHelp size={16} className="text-emmac-rose" aria-hidden="true" />
            <span>More questions about delivery or payment?</span>
            <Link
              href="/faq"
              className="font-semibold text-emmac-rose underline underline-offset-4 hover:text-emmac-berry"
            >
              Read our FAQs
            </Link>
          </div>
        </section>
      </div>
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
