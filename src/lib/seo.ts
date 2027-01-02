import type { Metadata } from "next";
import sanitizeHtml from "sanitize-html";
import { absoluteUrl, business, siteDescription, siteLegalName, siteName, siteUrl } from "./site";

/** Stable ids so every page's JSON-LD points at one Organization and one WebSite. */
export const organizationId = `${siteUrl}/#organization`;
export const websiteId = `${siteUrl}/#website`;

type OgImage = { url: string; width?: number; height?: number; alt?: string };

export const defaultOgImage: OgImage = {
  url: "/images/hero.jpg",
  width: 1672,
  height: 941,
  alt: "Emmac Beauty: skincare and makeup in Nyahururu, Kenya",
};

/**
 * Metadata for one page. Next.js merges metadata shallowly, so a page that
 * leaves out openGraph inherits the home page's og:url and og:title. Build
 * every indexable page through this helper so its canonical, Open Graph and
 * Twitter tags all describe that page.
 */
export function pageMetadata({
  title,
  description,
  path,
  images,
  index = true,
  absoluteTitle = false,
}: {
  title: string;
  description: string;
  /** Canonical path, e.g. "/shop/skincare". Omit to emit no canonical. */
  path?: string;
  images?: OgImage[];
  /** false → noindex, follow (links are still crawled). */
  index?: boolean;
  /** true when `title` already carries the brand and must skip the "%s | Emmac" template. */
  absoluteTitle?: boolean;
}): Metadata {
  const socialTitle = absoluteTitle ? title : `${title} | ${siteName}`;
  const ogImages = images?.length ? images : [defaultOgImage];
  return {
    title: absoluteTitle ? { absolute: title } : title,
    description,
    ...(path ? { alternates: { canonical: path } } : {}),
    openGraph: {
      type: "website",
      locale: "en_KE",
      siteName: siteLegalName,
      title: socialTitle,
      description,
      ...(path ? { url: path } : {}),
      images: ogImages,
    },
    twitter: {
      card: "summary_large_image",
      title: socialTitle,
      description,
      images: ogImages.map((image) => ({ url: image.url, alt: image.alt })),
    },
    ...(index ? {} : { robots: { index: false, follow: true } }),
  };
}

const entities: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
};

/** HTML (or plain text) to a single line of text. */
export function plainText(input: string) {
  // Block ends become spaces first, so "<p>Cream</p><p>Gentle</p>" reads
  // "Cream Gentle" rather than "CreamGentle".
  const spaced = (input || "").replace(/<\/(p|div|li|h[1-6]|blockquote|tr|td)>|<br\s*\/?>/gi, " ");
  return sanitizeHtml(spaced, { allowedTags: [], allowedAttributes: {} })
    .replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (match, code: string) => {
      if (code[0] !== "#") return entities[code.toLowerCase()] ?? match;
      const point =
        code[1]?.toLowerCase() === "x" ? parseInt(code.slice(2), 16) : Number(code.slice(1));
      return Number.isFinite(point) ? String.fromCodePoint(point) : match;
    })
    .replace(/\s+/g, " ")
    .trim();
}

/** Shortens text at a word boundary so snippets never end mid-word. */
export function truncate(text: string, max = 158) {
  if (text.length <= max) return text;
  const cut = text.slice(0, max - 1);
  const lastSpace = cut.lastIndexOf(" ");
  return `${(lastSpace > max * 0.6 ? cut.slice(0, lastSpace) : cut).replace(/[\s,;:.–-]+$/, "")}…`;
}

export function breadcrumbJsonLd(items: Array<{ name: string; path: string }>) {
  return {
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  };
}

/** The brand entity, shared by every page through the root layout. */
export function organizationJsonLd() {
  return {
    "@type": ["OnlineStore", "Store"],
    "@id": organizationId,
    name: siteLegalName,
    alternateName: siteName,
    url: siteUrl,
    logo: { "@type": "ImageObject", url: absoluteUrl("/images/logo.png"), width: 512, height: 512 },
    image: absoluteUrl(defaultOgImage.url),
    description: siteDescription,
    address: {
      "@type": "PostalAddress",
      streetAddress: business.streetAddress,
      addressLocality: business.locality,
      addressCountry: business.country,
    },
    areaServed: { "@type": "Country", name: business.countryName },
    openingHoursSpecification: {
      "@type": "OpeningHoursSpecification",
      dayOfWeek: business.openingHours.days,
      opens: business.openingHours.opens,
      closes: business.openingHours.closes,
    },
    currenciesAccepted: business.currency,
    paymentAccepted: business.paymentAccepted.join(", "),
    ...(business.sameAs.length ? { sameAs: business.sameAs } : {}),
  };
}

export function websiteJsonLd() {
  return {
    "@type": "WebSite",
    "@id": websiteId,
    name: siteLegalName,
    alternateName: siteName,
    url: siteUrl,
    inLanguage: "en-KE",
    publisher: { "@id": organizationId },
    potentialAction: {
      "@type": "SearchAction",
      target: { "@type": "EntryPoint", urlTemplate: `${siteUrl}/shop?q={search_term_string}` },
      "query-input": "required name=search_term_string",
    },
  };
}
