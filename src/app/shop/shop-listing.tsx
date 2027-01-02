// Shared by /shop and /shop/[category]; not a route itself.
import type { Metadata } from "next";
import Link from "next/link";
import { cache } from "react";
import { getPublic } from "@/lib/server-api";
import { ShopResults } from "@/components/shop-results";
import { JsonLd } from "@/components/json-ld";
import {
  PAGE_SIZE,
  pageNumber,
  productQuery,
  shopHref,
  type CatalogFilters,
} from "@/lib/catalog-query";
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
 * with their own canonical, title and description, and so is each further page
 * of their products (?page=2). Sorting folds back into that page's canonical. Searches and filter combinations stay crawlable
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

  const page = pageNumber(filters.page);
  const ownName = facetCategory?.name || category?.name;
  // Two categories can share a name ("Eau de Parfum" for women and for men). Name the
  // parent in those, so their titles differ.
  const twin =
    facetCategory &&
    facets?.categories.some((item) => item !== facetCategory && item.name === facetCategory.name);
  const parentName = facets?.categories.find((item) => item.id === facetCategory?.parentId)?.name;
  const categoryName = twin && parentName ? `${parentName}: ${ownName}` : ownName;
  const brandName = brand?.name;
  const count = facetCategory?.count ?? brand?.count ?? facets?.total;
  const countText = count ? `${count} ` : "";
  // The landing page, and this page of it: page 2 is its own canonical.
  const basePath = shopHref({ category: filters.category, brand: filters.brand });
  const path = shopHref({ category: filters.category, brand: filters.brand }, page);
  const pages = count === undefined ? undefined : Math.max(1, Math.ceil(count / PAGE_SIZE));
  const shared = { basePath, path, page, pages };
  const pageTitle = (title: string) => (page > 1 ? `${title}, Page ${page}` : title);
  const pageDescription = (text: string) => truncate(page > 1 ? `Page ${page}: ${text}` : text);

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
      ...shared,
      indexable: false,
      pages: undefined,
      title: `Search results for “${filters.q}”`,
      description: `Beauty products matching “${filters.q}” at Emmac, with prices in KES and delivery across Kenya.`,
      heading: `Results for “${filters.q}”`,
      trail,
    };
  }
  if (categoryName) {
    const name = categoryName;
    return {
      ...shared,
      indexable,
      title: pageTitle(`Buy ${name} Online in Kenya`),
      description: pageDescription(
        [
          category?.description?.trim(),
          `Shop ${countText}${count === 1 ? "product" : "products"} in ${name} at Emmac, with prices in KES, M-Pesa payment and delivery across Kenya.`,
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
      ...shared,
      indexable,
      title: pageTitle(`${brandName} Products in Kenya`),
      description: pageDescription(
        `Shop ${countText}${brandName} beauty products at Emmac. Prices in KES, M-Pesa payment and delivery across Kenya or pickup in Nyahururu.`,
      ),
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
    ...shared,
    indexable,
    title: pageTitle("Shop Skincare, Makeup & Beauty Products in Kenya"),
    description: pageDescription(
      `Browse ${countText}${range} products at Emmac. Prices in KES, M-Pesa payment and delivery across Kenya or pickup in Nyahururu.`,
    ),
    heading: undefined,
    trail,
  };
}

/**
 * Whether this shop URL is a real page. Unknown categories and pages past the
 * last product 404; a real category with no products yet still renders
 * (noindex). Call it before the first byte is sent, so the status is right.
 * When the whole catalogue is unreachable it throws: a 500 tells search engines
 * to come back, where an empty 200 would read as "this shelf is gone".
 */
export async function listingExists(filters: CatalogFilters) {
  const [facets, categories] = await Promise.all([getFacets(), getCategories()]);
  if (!facets && !categories) throw new Error("Catalogue unavailable");
  if (
    filters.category &&
    categories &&
    !categories.some((item) => item.slug === filters.category)
  ) {
    return false;
  }
  const view = describeShop(filters, facets, categories);
  return !view.indexable || view.pages === undefined || view.page <= view.pages;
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
      ? [{ name: view.heading, path: view.basePath }]
      : []),
  ];
  return (
    <>
      <ShopResults initial={products} filters={params} crawlPages={view.indexable} />
      <BrowseMore filters={params} facets={facets} />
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
                        position: (view.page - 1) * PAGE_SIZE + index + 1,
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

/**
 * Real links to the shelves next to this one. The filter panel uses buttons,
 * which crawlers do not press, so without these most subcategory and brand
 * pages would only be known from the sitemap.
 */
function BrowseMore({
  filters,
  facets,
}: {
  filters: CatalogFilters;
  facets: CatalogFacets | null;
}) {
  if (!facets) return null;
  const stocked = facets.categories.filter((item) => item.count > 0);
  const current = stocked.find((item) => item.slug === filters.category);
  const children = stocked.filter((item) =>
    current ? item.parentId === current.id : item.level === 1,
  );
  const siblings = current?.parentId
    ? stocked.filter((item) => item.parentId === current.parentId && item !== current)
    : [];
  const parent = stocked.find((item) => item.id === current?.parentId);
  const groups = [
    {
      title: current ? `Shop ${current.name} by type` : "Shop by category",
      links: children.map((item) => ({ name: item.name, href: categoryPath(item.slug) })),
    },
    {
      title: parent ? `More in ${parent.name}` : "",
      links: siblings.map((item) => ({ name: item.name, href: categoryPath(item.slug) })),
    },
    {
      title: "Shop by brand",
      links: current
        ? []
        : facets.brands
            .filter((brand) => brand.count > 0 && brand.slug !== filters.brand)
            .map((brand) => ({ name: brand.name, href: shopHref({ brand: brand.slug }) })),
    },
  ].filter((group) => group.links.length > 0);
  if (!groups.length) return null;
  return (
    <div className="shop-browse-more">
      {groups.map((group) => (
        <nav key={group.title} aria-label={group.title}>
          <h2>{group.title}</h2>
          <ul>
            {group.links.map((link) => (
              <li key={link.href}>
                <Link href={link.href} prefetch={false}>
                  {link.name}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      ))}
    </div>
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
