import { trustedClientIP } from "@/lib/proxy-security";

const WINDOW_MS = 60_000;

/** Counts requests per minute in this server process, in total and per known visitor. */
export function createRateLimit({ total, perVisitor }: { total: number; perVisitor: number }) {
  const visitors = new Map<string, number>();
  let windowEndsAt = 0;
  let requestsInWindow = 0;

  return function allowRequest(request: Request) {
    const now = Date.now();
    if (now >= windowEndsAt) {
      visitors.clear();
      requestsInWindow = 0;
      windowEndsAt = now + WINDOW_MS;
    }
    if (requestsInWindow >= total) return false;
    const ip = trustedClientIP(request);
    if (ip) {
      const count = visitors.get(ip) ?? 0;
      if (count >= perVisitor) return false;
      visitors.set(ip, count + 1);
    }
    requestsInWindow++;
    return true;
  };
}
