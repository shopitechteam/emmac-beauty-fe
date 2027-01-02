import type { Metadata } from "next";
import { cache } from "react";
import sanitizeHtml from "sanitize-html";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronRight } from "lucide-react";
import { JsonLd } from "@/components/json-ld";
import { ProductExperience } from "@/components/product-experience";
import { getPublic, getPublicResource } from "@/lib/server-api";
import { breadcrumbJsonLd, organizationId, pageMetadata, plainText, truncate } from "@/lib/seo";
import {
  activeVariants,
  categoryTrail,
  defaultVariant,
  displayName,
  isInternalUrl,
  optionLabel,
  priceSummary,
  productImages,
  variantDetails,
  variantPath,
} from "@/lib/product-facts";
import { absoluteUrl, categoryPath } from "@/lib/site";
import type {
  Category,
  Page,
  Product,
  ProductCard,
  Review,
  ReviewStats,
  Variant,
} from "@/lib/types";
import "./product-mobile.css";

// Shared by generateMetadata and the page, so each request reads the API once.
const getProduct = cache((slug: string) =>
  getPublicResource<Product>(`products/${encodeURIComponent(slug)}`, true),
);
const getCategories = cache(() => getPublic<Category[]>("categories"));

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const p = await getProduct(slug);
  if (!p) return { title: "Product not found", robots: { index: false, follow: true } };
  const category = categoryTrail(await getCategories(), p.category?.id).at(-1);
  const name = displayName(p);
  const summary = plainText(p.seoDescription || p.shortDescription || p.description || "");
  const priceText = priceSummary(p);
  const description = truncate(
    summary ||
      [
        `Buy ${name} online at Emmac${category ? ` in ${category.name}` : ""}.`,
        priceText && `${priceText}.`,
        "Pay with M-Pesa, delivery across Kenya or pickup in Nyahururu.",
      ]
        .filter(Boolean)
        .join(" "),
  );
  const image = productImages(p)[0];
  // ?variant= opens one option of the same product, so every option shares this canonical.
  return pageMetadata({
    title: p.seoTitle?.trim() || name,
    description,
    path: `/products/${p.slug}`,
    images: image ? [{ url: image, alt: name }] : undefined,
  });
}

export default async function ProductPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ variant?: string }>;
}) {
  const [{ slug }, { variant: requested }] = await Promise.all([params, searchParams]);
  const p = await getProduct(slug);
  if (!p) notFound();
  const variants = activeVariants(p);
  const initialVariant =
    variants.find((variant) => variant.id === requested) ?? defaultVariant(variants);
  const trail = categoryTrail(await getCategories(), p.category?.id);
  // The product's own shelf first, then the shelf above it: many shelves hold
  // only two or three products.
  const wider = trail.at(-2);
  const [relatedPage, widerPage, reviews, reviewStats] = await Promise.all([
    p.category?.id
      ? getPublic<Page<ProductCard>>(
          `products?category=${encodeURIComponent(p.category.id)}&limit=5`,
        )
      : Promise.resolve(null),
    wider
      ? getPublic<Page<ProductCard>>(
          `products?categorySlug=${encodeURIComponent(wider.slug)}&limit=9`,
        )
      : Promise.resolve(null),
    getPublic<Page<Review>>(`reviews/product/${p.id}?limit=5`, true),
    getPublic<ReviewStats>(`reviews/product/${p.id}/stats`, true),
  ]);
  const related = [
    ...new Map(
      [...(relatedPage?.items ?? []), ...(widerPage?.items ?? [])].map((item) => [item.id, item]),
    ).values(),
  ]
    .filter((item) => item.id !== p.id)
    .slice(0, 4);
  const path = `/products/${p.slug}`;
  const crumbs = [
    { name: "Home", path: "/" },
    { name: "Shop", path: "/shop" },
    ...trail.map((item) => ({
      name: item.name,
      path: categoryPath(item.slug),
    })),
    { name: p.name, path },
  ];
  const safeProduct = {
    ...p,
    description: "",
    shortDescription: plainText(p.shortDescription || ""),
  };
  return (
    <>
      <nav className="container pdp-breadcrumb-nav" aria-label="Breadcrumb">
        <ol className="breadcrumbs pdp-breadcrumbs">
          {crumbs.map((crumb, index) => (
            <li key={crumb.path} className="flex min-w-0 items-center gap-2.25">
              {index > 0 && <ChevronRight size={15} aria-hidden="true" />}
              {index < crumbs.length - 1 ? (
                <Link href={crumb.path}>{crumb.name}</Link>
              ) : (
                <span aria-current="page">{crumb.name}</span>
              )}
            </li>
          ))}
        </ol>
      </nav>
      <ProductExperience
        key={initialVariant?.id}
        product={safeProduct}
        initialVariantId={initialVariant?.id ?? ""}
        backHref={trail.length > 0 ? categoryPath(trail[trail.length - 1].slug) : "/shop"}
        descriptionHtml={richDescription(p.description || "")}
        related={related}
        reviews={reviews}
        reviewStats={reviewStats}
      />
      <JsonLd data={[productJsonLd(p, trail, reviews, reviewStats), breadcrumbJsonLd(crumbs)]} />
    </>
  );
}

function availability(variant: Variant) {
  if (variant.stock > 0) return "https://schema.org/InStock";
  return variant.isOnRequest ? "https://schema.org/BackOrder" : "https://schema.org/OutOfStock";
}

/**
 * Product structured data built only from what the page shows: real prices and
 * stock. One option → Product; several → ProductGroup with one Product per
 * option, each with the address that opens it.
 *
 * Ratings are only declared when every published review comes from someone who
 * bought the product here. Google's rules forbid marking up reviews that are not
 * from real customers, and a breach can cost the whole site its rich results.
 */
function productJsonLd(
  p: Product,
  trail: Category[],
  reviews: Page<Review> | null,
  stats: ReviewStats | null,
) {
  const url = absoluteUrl(`/products/${p.slug}`);
  const variants = activeVariants(p).filter((variant) => variant.price > 0);
  const images = productImages(p);
  const genuine = Boolean(stats?.totalReviews) && stats?.verifiedCount === stats?.totalReviews;
  const offer = (variant: Variant) => ({
    "@type": "Offer",
    url: absoluteUrl(variantPath(p, variant)),
    sku: variant.sku,
    price: variant.price,
    priceCurrency: "KES",
    availability: availability(variant),
    itemCondition: "https://schema.org/NewCondition",
    seller: { "@id": organizationId },
  });
  const publishedReviews = (genuine ? (reviews?.items ?? []) : []).filter(
    (review) => review.status === "published" && review.user?.name && review.rating,
  );
  const shared = {
    "@id": `${url}#product`,
    name: p.name,
    url,
    description: truncate(plainText(p.description || p.shortDescription || ""), 5000) || undefined,
    image: images.length ? images : undefined,
    brand: p.brand ? { "@type": "Brand", name: p.brand } : undefined,
    category: trail.map((category) => category.name).join(" > ") || undefined,
    ...(stats && genuine
      ? {
          aggregateRating: {
            "@type": "AggregateRating",
            ratingValue: Number(stats.averageRating.toFixed(1)),
            reviewCount: stats.totalReviews,
            bestRating: 5,
            worstRating: 1,
          },
        }
      : {}),
    ...(publishedReviews.length
      ? {
          review: publishedReviews.map((review) => ({
            "@type": "Review",
            author: { "@type": "Person", name: review.user.name },
            datePublished: review.createdAt?.slice(0, 10),
            reviewBody: review.comment || undefined,
            reviewRating: {
              "@type": "Rating",
              ratingValue: review.rating,
              bestRating: 5,
              worstRating: 1,
            },
          })),
        }
      : {}),
  };

  if (variants.length <= 1) {
    const [only] = variants;
    return {
      "@type": "Product",
      ...shared,
      sku: only?.sku,
      gtin: only?.gtin || undefined,
      ...(only ? { offers: offer(only) } : {}),
    };
  }

  const variesBy = new Set<string>();
  return {
    "@type": "ProductGroup",
    ...shared,
    productGroupID: p.id,
    hasVariant: variants.map((variant) => {
      const properties = variantDetails(variant);
      for (const property of Object.keys(properties)) {
        variesBy.add(`https://schema.org/${property}`);
      }
      const label = optionLabel(variant);
      return {
        "@type": "Product",
        name: label ? `${p.name} – ${label}` : p.name,
        sku: variant.sku,
        gtin: variant.gtin || undefined,
        image: variant.imageUrls?.[0] || images[0],
        ...properties,
        offers: offer(variant),
      };
    }),
    ...(variesBy.size ? { variesBy: [...variesBy] } : {}),
  };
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
      "h3",
      "h4",
      "blockquote",
      "a",
    ],
    allowedAttributes: { a: ["href", "rel", "target"] },
    allowedSchemes: ["http", "https", "mailto"],
    allowProtocolRelative: false,
    transformTags: {
      // The description sits under the page's own "The details" h2, so its
      // headings step down one level to keep the outline in order.
      h2: "h3",
      h3: "h4",
      // Links to other sites must not pass on the shop's ranking signals.
      a: (tagName, attribs) => {
        const href = attribs.href || "";
        const attributes: Record<string, string> = isInternalUrl(href)
          ? { href }
          : { href, rel: "nofollow noopener noreferrer", target: "_blank" };
        return { tagName, attribs: attributes };
      },
    },
  });
}
