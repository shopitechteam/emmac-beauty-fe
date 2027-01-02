/**
 * Whether search engines may index this deployment. Only a real https address
 * counts, so local builds and previews stay out of results on their own. Set
 * SITE_INDEXING=off for a staging site that has its own https address.
 *
 * Read by next.config.ts at build time, so a change needs a new build.
 */
export function siteIsIndexable(env: Record<string, string | undefined> = process.env) {
  if (env.SITE_INDEXING?.trim().toLowerCase() === "off") return false;
  if (env.VERCEL_ENV && env.VERCEL_ENV !== "production") return false;
  try {
    const { protocol, hostname } = new URL(env.NEXT_PUBLIC_SITE_URL ?? "");
    return protocol === "https:" && hostname !== "localhost" && !/^[\d.]+$/.test(hostname);
  } catch {
    return false;
  }
}
