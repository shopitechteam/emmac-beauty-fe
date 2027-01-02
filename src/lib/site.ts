export const siteName = "Emmac";
/** The name on the shop sign, receipts and the logo. Search engines get both. */
export const siteLegalName = "Emmac Beauty";
export const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(
  /\/$/,
  "",
);
export const siteTitle = "Emmac Beauty | Skincare & Makeup Shop in Nyahururu, Kenya";
export const siteDescription =
  "Emmac is a beauty shop in Nyahururu, Kenya. Shop skincare, makeup and everyday beauty essentials in KES, pay with M-Pesa and get delivery across Kenya.";

/**
 * Business facts used in structured data, the footer, the FAQ and llms.txt.
 * Keep them here so every page (and every search or AI engine) reads the same thing.
 */
export const business = {
  streetAddress: "Mairo Inya, near the 4NTE and tuktuk stages",
  locality: "Nyahururu",
  country: "KE",
  countryName: "Kenya",
  currency: "KES",
  paymentAccepted: ["M-Pesa", "Cash (shop pickup only)"],
  openingHours: {
    days: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
    opens: "08:00",
    closes: "18:00",
    label: "Monday to Saturday, 8am–6pm",
  },
  /** Public profiles (Instagram, Facebook, TikTok, Google Business Profile…). Add them as they go live. */
  sameAs: [] as string[],
};

/** The PDF of a customer's own order. The proxy answers with a file, so use a plain link. */
export const receiptHref = (reference: string) =>
  `/api/bridge/orders/${encodeURIComponent(reference)}/receipt`;

/** The landing page of one category: /shop/skincare. Subcategories are flat too: /shop/face-oils. */
export const categoryPath = (slug: string) => `/shop/${encodeURIComponent(slug)}`;

export const absoluteUrl = (path = "/") =>
  /^https?:\/\//.test(path) ? path : `${siteUrl}${path.startsWith("/") ? path : `/${path}`}`;

/**
 * Hosts whose images next/image may resize and convert. Must match
 * images.remotePatterns in next.config.ts; anything else is served as-is.
 */
export const mediaHosts = (process.env.NEXT_PUBLIC_MEDIA_HOSTS || "media.shopi.co.ke")
  .split(",")
  .map((host) => host.trim())
  .filter(Boolean);

/** Whether next/image can optimise this source (local file or an allowed media host). */
export function canOptimizeImage(src: string) {
  if (src.startsWith("/")) return !src.startsWith("//");
  try {
    const url = new URL(src);
    return url.protocol === "https:" && mediaHosts.includes(url.hostname);
  } catch {
    return false;
  }
}

export const money = (amount: number) =>
  `KSh ${new Intl.NumberFormat("en-KE", { maximumFractionDigits: 0 }).format(amount || 0)}`;
