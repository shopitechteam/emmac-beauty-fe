import type { NextConfig } from "next";

// Product and category pictures come from the media CDN. Listing the host lets
// next/image resize them and serve WebP instead of the full-size originals.
// Keep in sync with mediaHosts in src/lib/site.ts (same env variable).
const mediaHosts = (process.env.NEXT_PUBLIC_MEDIA_HOSTS || "media.shopi.co.ke")
  .split(",")
  .map((host) => host.trim())
  .filter(Boolean);

// Bots that read the raw HTML without running JavaScript. Next.js streams
// generateMetadata output into <body> for everyone else, so these get a
// blocking render with <title>, canonical and meta tags in <head>. The first
// half is Next.js's own default list (htmlLimitedBots replaces it); the second
// half adds the AI search and answer-engine crawlers, which fetch raw HTML
// without running JavaScript. Keep the list short: every match waits for
// generateMetadata before the response starts.
const htmlLimitedBots = new RegExp(
  [
    "[\\w-]-Google|Google-[\\w-]|Chrome-Lighthouse|Slurp|DuckDuckBot|baiduspider|yandex|sogou",
    "bitlybot|tumblr|vkShare|quora link preview|redditbot|ia_archiver|Bingbot|BingPreview",
    "applebot|facebookexternalhit|facebookcatalog|Twitterbot|LinkedInBot|Slackbot|Discordbot",
    "WhatsApp|SkypeUriPreview|Yeti|googleweblight",
    "GPTBot|OAI-SearchBot|ChatGPT-User|ClaudeBot|Claude-SearchBot|Claude-User",
    "PerplexityBot|Perplexity-User",
  ].join("|"),
  "i",
);

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  htmlLimitedBots,
  images: {
    remotePatterns: mediaHosts.map((hostname) => ({ protocol: "https" as const, hostname })),
    // Optimised images are cached for a day; product photos rarely change at the same URL.
    minimumCacheTTL: 86400,
  },
  turbopack: {
    rules: {
      "*.css": { loaders: ["@tailwindcss/turbopack"] },
    },
  },
};

export default nextConfig;
