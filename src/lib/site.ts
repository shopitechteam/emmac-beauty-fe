export const siteName = "Emmac";
export const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(
  /\/$/,
  "",
);
export const siteDescription =
  "Discover skincare, makeup and beauty essentials at Emmac. A warm, considered beauty shopping experience for Kenya.";
export const money = (amount: number) =>
  `KSh ${new Intl.NumberFormat("en-KE", { maximumFractionDigits: 0 }).format(amount || 0)}`;
