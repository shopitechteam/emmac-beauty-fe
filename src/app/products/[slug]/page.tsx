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
import { absoluteUrl, categoryPath, money, siteUrl } from "@/lib/site";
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
  const variants = activeVariants(p);
  const prices = variants.map((variant) => variant.price).filter((price) => price > 0);
  const priceText = prices.length
    ? `${new Set(prices).size > 1 ? "From " : ""}${money(Math.min(...prices))}`
    : "";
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
  return pageMetadata({
    title: p.seoTitle?.trim() || name,
    description,
    path: `/products/${p.slug}`,
    images: image ? [{ url: image, alt: name }] : undefined,
  });
}

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const p = await getProduct(slug);
  if (!p) notFound();
  const [categories, relatedPage, reviews, reviewStats] = await Promise.all([
    getCategories(),
    p.category?.id
      ? getPublic<Page<ProductCard>>(
          `products?category=${encodeURIComponent(p.category.id)}&limit=5`,
        )
      : Promise.resolve(null),
    getPublic<Page<Review>>(`reviews/product/${p.id}?limit=5`, true),
    getPublic<ReviewStats>(`reviews/product/${p.id}/stats`, true),
  ]);
  const trail = categoryTrail(categories, p.category?.id);
  const related = relatedPage?.items.filter((item) => item.id !== p.id).slice(0, 4) ?? [];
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
        product={safeProduct}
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

/** "CeraVe Cream" stays as is; "Pawpaw" becomes "Pawpaw by Coi". */
function displayName(p: Product) {
  return p.brand && !p.name.toLowerCase().includes(p.brand.toLowerCase())
    ? `${p.name} by ${p.brand}`
    : p.name;
}

function activeVariants(p: Product) {
  return p.variants?.filter((variant) => variant.isActive) ?? [];
}

function productImages(p: Product) {
  return Array.from(
    new Set(
      [p.heroImageUrl, ...activeVariants(p).flatMap((variant) => variant.imageUrls ?? [])].filter(
        Boolean,
      ),
    ),
  );
}

/** The category and its parents, top level first: Skincare › Moisturisers. */
function categoryTrail(categories: Category[] | null, id?: string) {
  const byId = new Map((categories ?? []).map((category) => [category.id, category]));
  const trail: Category[] = [];
  for (
    let category = id ? byId.get(id) : undefined;
    category && !trail.includes(category);
    category = category.parentId ? byId.get(category.parentId) : undefined
  ) {
    trail.unshift(category);
  }
  return trail;
}

function availability(variant: Variant) {
  if (variant.stock > 0) return "https://schema.org/InStock";
  return variant.isOnRequest ? "https://schema.org/BackOrder" : "https://schema.org/OutOfStock";
}

/** schema.org properties Google understands for "variesBy"; other attributes are left out. */
const variantProperties: Record<string, string> = {
  size: "size",
  volume: "size",
  weight: "size",
  color: "color",
  colour: "color",
  shade: "color",
  material: "material",
  pattern: "pattern",
};

/**
 * Product structured data built only from what the page shows: real prices,
 * stock and published reviews. One option → Product; several → ProductGroup
 * with one Product per option, which is how Google reads variants.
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
  const offer = (variant: Variant) => ({
    "@type": "Offer",
    url,
    sku: variant.sku,
    price: variant.price,
    priceCurrency: "KES",
    availability: availability(variant),
    itemCondition: "https://schema.org/NewCondition",
    seller: { "@id": organizationId },
  });
  const publishedReviews = (reviews?.items ?? []).filter(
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
    ...(stats?.totalReviews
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
      ...(only ? { offers: offer(only) } : {}),
    };
  }

  const variesBy = new Set<string>();
  return {
    "@type": "ProductGroup",
    ...shared,
    productGroupID: p.id,
    hasVariant: variants.map((variant) => {
      const properties: Record<string, string> = {};
      for (const attribute of variant.attributes ?? []) {
        const property = variantProperties[attribute.name?.trim().toLowerCase() ?? ""];
        if (property && attribute.value) {
          properties[property] = attribute.value;
          variesBy.add(`https://schema.org/${property}`);
        }
      }
      const label = variant.attributes
        ?.map((attribute) => attribute.value)
        .filter(Boolean)
        .join(" · ");
      return {
        "@type": "Product",
        name: label ? `${p.name} – ${label}` : p.name,
        sku: variant.sku,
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
        const internal =
          (href.startsWith("/") && !href.startsWith("//")) || href.startsWith(`${siteUrl}/`);
        const attributes: Record<string, string> = internal
          ? { href }
          : { href, rel: "nofollow noopener noreferrer", target: "_blank" };
        return { tagName, attribs: attributes };
      },
    },
  });
}
