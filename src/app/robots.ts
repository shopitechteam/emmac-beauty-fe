import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site";

/**
 * Crawling rules for every bot, AI search crawlers included (GPTBot,
 * OAI-SearchBot, ClaudeBot, PerplexityBot, Google-Extended…): the wildcard
 * rule lets them all read the public catalogue.
 *
 * Only the API is blocked. Cart, checkout, account, order and receipt pages
 * are kept out of results with a noindex meta tag instead; blocking them here
 * would hide that tag from search engines, and the cart and account pages,
 * linked from every footer, could then be indexed as bare URLs.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/api/"],
    },
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
