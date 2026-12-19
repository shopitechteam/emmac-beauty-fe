import type { Metadata } from "next";
import sanitizeHtml from "sanitize-html";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronRight } from "lucide-react";
import { JsonLd } from "@/components/json-ld";
import { ProductExperience } from "@/components/product-experience";
import { getPublic } from "@/lib/server-api";
import { siteUrl } from "@/lib/site";
import type {
  Category,
  Page,
  Product,
  ProductCard,
  Review,
  ReviewStats,
} from "@/lib/types";

async function product(slug: string) {
  return getPublic<Product>(`products/${encodeURIComponent(slug)}`, true);
}
export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const p = await product(slug);
  if (!p) return { title: "Product not found", robots: { index: false } };
  const description = plainDescription(
    p.shortDescription || p.description || `Shop ${p.name} at Emmac Kenya.`,
  ).slice(0, 155);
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
  const [categories, relatedPage, reviews, reviewStats] = await Promise.all([
    getPublic<Category[]>("categories"),
    p.category?.id
      ? getPublic<Page<ProductCard>>(
          `products?category=${encodeURIComponent(p.category.id)}&limit=5`,
        )
      : Promise.resolve(null),
    getPublic<Page<Review>>(`reviews/product/${p.id}?limit=5`, true),
    getPublic<ReviewStats>(`reviews/product/${p.id}/stats`, true),
  ]);
  const category = categories?.find((item) => item.id === p.category?.id);
  const related = relatedPage?.items.filter((item) => item.id !== p.id).slice(0, 4) ?? [];
  const first = p.variants?.find((variant) => variant.isActive);
  const hero = p.heroImageUrl || first?.imageUrls?.[0] || "";
  const descriptionText = plainDescription(p.description || p.shortDescription || "");
  const safeProduct = {
    ...p,
    description: "",
    shortDescription: plainDescription(p.shortDescription || ""),
  };
  return (
    <>
      <nav className="container breadcrumbs pdp-breadcrumbs" aria-label="Breadcrumb">
        <Link href="/">Home</Link>
        <ChevronRight size={15} />
        <Link href="/shop">Shop</Link>
        {category && (
          <>
            <ChevronRight size={15} />
            <Link href={`/shop?category=${encodeURIComponent(category.slug)}`}>
              {category.name}
            </Link>
          </>
        )}
        <ChevronRight size={15} />
        <span aria-current="page">{p.name}</span>
      </nav>
      <ProductExperience
        product={safeProduct}
        descriptionHtml={richDescription(p.description || "")}
        related={related}
        reviews={reviews}
        reviewStats={reviewStats}
      />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Product",
          name: p.name,
          description: descriptionText,
          image: hero ? [hero] : undefined,
          sku: first?.sku,
          brand: { "@type": "Brand", name: p.brand },
          ...(reviewStats?.totalReviews
            ? {
                aggregateRating: {
                  "@type": "AggregateRating",
                  ratingValue: reviewStats.averageRating,
                  reviewCount: reviewStats.totalReviews,
                  bestRating: 5,
                  worstRating: 1,
                },
              }
            : {}),
          offers: {
            "@type": "Offer",
            url: `${siteUrl}/products/${p.slug}`,
            priceCurrency: "KES",
            price: p.minPrice,
            availability: p.inStock
              ? "https://schema.org/InStock"
              : "https://schema.org/OutOfStock",
          },
        }}
      />
    </>
  );
}

function richDescription(input: string): string {
  return sanitizeHtml(input, {
    allowedTags: [
      "p",
      "br",
      "strong",
      "b",
      "em",
      "i",
      "ul",
      "ol",
      "li",
      "h2",
      "h3",
      "h4",
      "blockquote",
      "a",
    ],
    allowedAttributes: { a: ["href"] },
    allowedSchemes: ["http", "https", "mailto"],
    allowProtocolRelative: false,
  });
}

function plainDescription(input: string): string {
  return sanitizeHtml(input, { allowedTags: [], allowedAttributes: {} })
    .replace(/\s+/g, " ")
    .trim();
}
