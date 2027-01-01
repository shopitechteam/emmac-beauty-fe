import { isIP } from "node:net";
import { siteUrl } from "@/lib/site";

/** Only configure a header that the ingress always overwrites. */
export function trustedClientIP(request: Request) {
  const header = process.env.TRUSTED_CLIENT_IP_HEADER?.trim();
  const ip = header ? request.headers.get(header)?.trim() : undefined;
  return ip && isIP(ip) ? ip : undefined;
}

export function forwardedClientIP(request: Request): Record<string, string> {
  const ip = trustedClientIP(request);
  return ip ? { "X-Forwarded-For": ip } : {};
}

export function fromStorefront(request: Request) {
  const origin = request.headers.get("origin");
  const site = request.headers.get("sec-fetch-site");
  if (origin)
    return site === "same-origin" || origin === new URL(request.url).origin || origin === siteUrl;
  return site !== "cross-site" && site !== "same-site";
}
