import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronRight, PackageCheck, ShieldCheck } from "lucide-react";
import { JsonLd } from "@/components/json-ld";
import { AddToBag } from "@/components/add-to-bag";
import { getPublic } from "@/lib/server-api";
import { money, siteUrl } from "@/lib/site";
import type { Product } from "@/lib/types";
async function product(slug: string) {
  return getPublic<Product>(`products/${encodeURIComponent(slug)}`);
}
export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const p = await product(slug);
  if (!p) return { title: "Product not found", robots: { index: false } };
  const description =
    p.shortDescription || p.description?.slice(0, 155) || `Shop ${p.name} at Emmac Kenya.`;
  return {
    title: `${p.name} by ${p.brand}`,
    description,
    alternates: { canonical: `/products/${p.slug}` },
    openGraph: { title: p.name, description, images: p.heroImageUrl ? [p.heroImageUrl] : [] },
  };
}

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const p = await product(slug);
  if (!p) notFound();
  const hero = p.heroImageUrl || p.variants?.flatMap((v) => v.imageUrls || [])[0] || "";
  const active = p.variants?.filter((v) => v.isActive) || [];
  const first = active[0];
  return (
    <>
      <div className="container breadcrumbs">
        <Link href="/">Home</Link>
        <ChevronRight size={15} />
        <Link href="/shop">Shop</Link>
        <ChevronRight size={15} />
        <span>{p.name}</span>
      </div>
      <section className="container product-detail">
        <div className="detail-visual">
          {hero ? (
            <Image
              src={hero}
              alt={`${p.name} by ${p.brand}`}
              fill
              unoptimized
              sizes="(max-width: 800px) 100vw, 50vw"
            />
          ) : (
            <div className="detail-placeholder">
              emmac<span>.</span>
            </div>
          )}
        </div>
        <div className="detail-info">
          <span className="eyebrow">{p.brand}</span>
          <h1>{p.name}</h1>
          <p className="detail-price">{money(first?.price || p.minPrice)}</p>
          <p className="detail-description">{p.shortDescription || p.description}</p>
          <AddToBag productId={p.id} variants={active} />
          <div className="detail-promises">
            <span>
              <PackageCheck size={20} /> Delivery across Kenya
            </span>
            <span>
              <ShieldCheck size={20} /> Secure checkout
            </span>
          </div>
        </div>
      </section>
      <section className="container detail-lower">
        <div>
          <span className="eyebrow">The details</span>
          <h2>
            More to <em>love.</em>
          </h2>
        </div>
        <div>
          <p>{p.description}</p>
          {p.specifications?.length ? (
            <dl>
              {p.specifications.map((spec, i) =>
                Object.entries(spec).map(([key, value]) => (
                  <div key={`${i}-${key}`}>
                    <dt>{key}</dt>
                    <dd>{value}</dd>
                  </div>
                )),
              )}
            </dl>
          ) : null}
        </div>
      </section>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Product",
          name: p.name,
          description: p.description,
          image: hero ? [hero] : undefined,
          sku: first?.sku,
          brand: { "@type": "Brand", name: p.brand },
          offers: {
            "@type": "Offer",
            url: `${siteUrl}/products/${p.slug}`,
            priceCurrency: "KES",
            price: first?.price || p.minPrice,
            availability: p.inStock
              ? "https://schema.org/InStock"
              : "https://schema.org/OutOfStock",
          },
        }}
      />
    </>
  );
}
