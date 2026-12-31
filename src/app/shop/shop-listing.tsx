// Shared by /shop and /shop/[category]; not a route itself.
import type { Metadata } from "next";
import { cache } from "react";
import { getPublic } from "@/lib/server-api";
import { ShopResults } from "@/components/shop-results";
import { JsonLd } from "@/components/json-ld";
import { productQuery, type CatalogFilters } from "@/lib/catalog-query";
import { breadcrumbJsonLd, pageMetadata, truncate, websiteId } from "@/lib/seo";
import { absoluteUrl, categoryPath } from "@/lib/site";
import type { CatalogFacets, Category, Page, ProductCard } from "@/lib/types";

// Shared by generateMetadata and the page, so each request reads the API once.
// Both are cached for a minute: they frame every shop page and rarely change, and
// the facets are the slowest call of all. Products themselves are always live.
const getFacets = cache(() => getPublic<CatalogFacets>("products/facets"));
const getCategories = cache(() => getPublic<Category[]>("categories"));

/** Filters that narrow a listing without making it a page worth its own search result. */
const refinements = ["q", "min", "max", "stock", "sale", "rating"] as const;

/**
 * What a shop URL is, for search engines. The full collection (/shop), one
 * category (/shop/skincare) and one brand (/shop?brand=coi) are landing pages
 * with their own canonical, title and description. Sorting folds back into
 * that page's canonical. Searches and filter combinations stay crawlable
 * (noindex, follow) but are kept out of the index as near-duplicates.
 */
function describeShop(
  filters: CatalogFilters,
  facets: CatalogFacets | null,
  categories: Category[] | null,
) {
  const facetCategory = filters.category
    ? facets?.categories.find((item) => item.slug === filters.category)
    : undefined;
  const category = filters.category
    ? categories?.find((item) => item.slug === filters.category)
    : undefined;
  const brand = filters.brand
    ? facets?.brands.find((item) => item.slug === filters.brand)
    : undefined;
  // An unknown or empty category/brand lists nothing: keep it out of the index.
  // When the facets could not load, assume it exists rather than drop a real page.
  const known = (slug: string | undefined, found: unknown) => !slug || !facets || Boolean(found);
  const indexable =
    !refinements.some((key) => filters[key]) &&
    !(filters.category && filters.brand) &&
    known(filters.category, facetCategory) &&
    known(filters.brand, brand);

  const categoryName = facetCategory?.name || category?.name;
  const brandName = brand?.name;
  const count = facetCategory?.count ?? brand?.count ?? facets?.total;
  const countText = count ? `${count} ` : "";
  const path = filters.category
    ? categoryPath(filters.category)
    : filters.brand
      ? `/shop?brand=${encodeURIComponent(filters.brand)}`
      : "/shop";

  // The category and its parents, top level first.
  const byId = new Map((categories ?? []).map((item) => [item.id, item]));
  const trail: Category[] = [];
  for (
    let item = category;
    item && !trail.includes(item);
    item = item.parentId ? byId.get(item.parentId) : undefined
  ) {
    trail.unshift(item);
  }

  if (filters.q) {
    return {
      indexable: false,
      path,
      title: `Search results for “${filters.q}”`,
      description: `Beauty products matching “${filters.q}” at Emmac, with prices in KES and delivery across Kenya.`,
      heading: `Results for “${filters.q}”`,
      trail,
    };
  }
  if (categoryName) {
    const name = categoryName;
    return {
      indexable,
      path,
      title: `Buy ${name} Online in Kenya`,
      description: truncate(
        [
          category?.description?.trim(),
          `Shop ${countText}${name.toLowerCase()} products at Emmac with prices in KES, M-Pesa payment and delivery across Kenya.`,
        ]
          .filter(Boolean)
          .join(" "),
      ),
      heading: name,
      image: category?.imageUrl
        ? { url: category.imageUrl, alt: category.imageAlt || name }
        : undefined,
      trail,
    };
  }
  if (brandName) {
    return {
      indexable,
      path,
      title: `${brandName} Products in Kenya`,
      description: `Shop ${countText}${brandName} beauty products at Emmac. Prices in KES, M-Pesa payment and delivery across Kenya or pickup in Nyahururu.`,
      heading: brandName,
      trail,
    };
  }
  const topCategories = (facets?.categories ?? [])
    .filter((item) => item.level === 1 && item.count > 0)
    .sort((a, b) => b.count - a.count)
    .slice(0, 4)
    .map((item) => item.name.toLowerCase());
  const range =
    topCategories.length > 1
      ? `${topCategories.slice(0, -1).join(", ")} and ${topCategories.at(-1)}`
      : "skincare, makeup and beauty";
  return {
    indexable,
    path,
    title: "Shop Skincare, Makeup & Beauty Products in Kenya",
    description: truncate(
      `Browse ${countText}${range} products at Emmac. Prices in KES, M-Pesa payment and delivery across Kenya or pickup in Nyahururu.`,
    ),
    heading: undefined,
    trail,
  };
}

/**
 * Whether a category slug exists at all. Unknown slugs 404; a real category
 * with no products yet still renders (noindex). When the API cannot be
 * reached, assume it exists rather than 404 a real page.
 */
export async function categoryExists(slug: string) {
  const categories = await getCategories();
  return !categories || categories.some((item) => item.slug === slug);
}

export async function shopMetadata(filters: CatalogFilters): Promise<Metadata> {
  const [facets, categories] = await Promise.all([getFacets(), getCategories()]);
  const view = describeShop(filters, facets, categories);
  return pageMetadata({
    title: view.title,
    description: view.description,
    path: view.indexable ? view.path : undefined,
    images: "image" in view && view.image ? [view.image] : undefined,
    index: view.indexable,
  });
}

/** What the shop layout needs: the filters, and each category's own description. */
export async function getShopChrome() {
  const [facets, categories] = await Promise.all([getFacets(), getCategories()]);
  const categoryIntros: Record<string, string> = {};
  for (const { slug, description } of categories ?? []) {
    if (description?.trim()) categoryIntros[slug] = description.trim();
  }
  if (facets) return { facets, categoryIntros };
  const products = await getPublic<Page<ProductCard>>("products?limit=100", true);
  return { facets: deriveFacets(products?.items || [], categories || []), categoryIntros };
}

/** The products behind /shop and /shop/[category]. */
export async function ShopListing({ filters: params }: { filters: CatalogFilters }) {
  const [products, facets, categories] = await Promise.all([
    getPublic<Page<ProductCard>>(`products?${productQuery(params)}`, true),
    getFacets(),
    getCategories(),
  ]);
  const view = describeShop(params, facets, categories);
  const url = absoluteUrl(view.path);
  const crumbs = [
    { name: "Home", path: "/" },
    { name: "Shop", path: "/shop" },
    ...view.trail.map((item) => ({
      name: item.name,
      path: categoryPath(item.slug),
    })),
    ...(params.brand && !params.category && view.heading
      ? [{ name: view.heading, path: view.path }]
      : []),
  ];
  return (
    <>
      <ShopResults initial={products} filters={params} />
      {view.indexable && (
        <JsonLd
          data={[
            {
              "@type": "CollectionPage",
              "@id": `${url}#webpage`,
              url,
              name: view.heading || view.title,
              description: view.description,
              inLanguage: "en-KE",
              isPartOf: { "@id": websiteId },
              breadcrumb: { "@id": `${url}#breadcrumb` },
              ...(products?.items?.length
                ? {
                    mainEntity: {
                      "@type": "ItemList",
                      numberOfItems: products.meta.total,
                      itemListElement: products.items.map((product, index) => ({
                        "@type": "ListItem",
                        position: index + 1,
                        url: absoluteUrl(`/products/${product.slug}`),
                        name: product.name,
                      })),
                    },
                  }
                : {}),
            },
            // The collection page itself is the last crumb.
            { ...breadcrumbJsonLd(crumbs), "@id": `${url}#breadcrumb` },
          ]}
        />
      )}
    </>
  );
}

function deriveFacets(products: ProductCard[], categories: Category[]): CatalogFacets {
  const byId = new Map(categories.map((category) => [category.id, category]));
  const counts = new Map<string, number>();
  const brands = new Map<string, { name: string; slug: string; count: number }>();
  for (const product of products) {
    const brandSlug = product.brand
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
    if (brandSlug) {
      const brand = brands.get(brandSlug) || { name: product.brand, slug: brandSlug, count: 0 };
      brand.count++;
      brands.set(brandSlug, brand);
    }
    let categoryId = product.categoryId;
    const seen = new Set<string>();
    while (categoryId && !seen.has(categoryId)) {
      seen.add(categoryId);
      counts.set(categoryId, (counts.get(categoryId) || 0) + 1);
      categoryId = byId.get(categoryId)?.parentId || undefined;
    }
  }
  const prices = products.map((product) => product.minPrice);
  return {
    total: products.length,
    categories: categories
      .filter((category) => counts.has(category.id))
      .map((category) => ({
        id: category.id,
        name: category.name,
        slug: category.slug,
        parentId: category.parentId || undefined,
        level: category.level || 1,
        count: counts.get(category.id) || 0,
      })),
    brands: [...brands.values()].sort((a, b) => a.name.localeCompare(b.name)),
    price: {
      min: prices.length ? Math.min(...prices) : 0,
      max: prices.length ? Math.max(...prices) : 0,
    },
    counts: {
      inStock: products.filter((product) => product.inStock).length,
      onSale: products.filter((product) => product.isOnSale).length,
      reviewed: products.filter((product) => (product.reviewCount || 0) > 0).length,
    },
  };
}
