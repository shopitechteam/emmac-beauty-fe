import type { ApiEnvelope } from "./types";
const base = (process.env.API_BASE_URL || "http://localhost:4000/api/v1").replace(/\/$/, "");

function request(path: string, live: boolean, signal?: AbortSignal) {
  return fetch(`${base}/${path.replace(/^\//, "")}`, {
    headers: process.env.EMMAC_API_KEY ? { "X-API-Key": process.env.EMMAC_API_KEY } : {},
    signal,
    ...(live ? { cache: "no-store" as const } : { next: { revalidate: 60 } }),
  });
}

/** Best-effort read: any failure becomes null, so a page can render without that block. */
export async function getPublic<T>(
  path: string,
  live = false,
  signal?: AbortSignal,
): Promise<T | null> {
  try {
    const response = await request(path, live, signal);
    if (!response.ok) return null;
    const result = (await response.json()) as ApiEnvelope<T>;
    return result.success ? result.data : null;
  } catch {
    return null;
  }
}

/**
 * Read the one resource a page is about (a product, say). Returns null only
 * when the API says it does not exist, so the page can 404. Outages and server
 * errors throw instead: the page then answers 500, which search engines treat
 * as temporary, rather than a 404 that would drop the page from the index.
 */
export async function getPublicResource<T>(path: string, live = false): Promise<T | null> {
  const response = await request(path, live);
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`Catalogue request failed: ${response.status} ${path}`);
  const result = (await response.json()) as ApiEnvelope<T>;
  if (result.success) return result.data;
  if (result.error.code === "NOT_FOUND") return null;
  throw new Error(`Catalogue request failed: ${result.error.code} ${path}`);
}
