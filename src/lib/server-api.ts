import type { ApiEnvelope } from "./types";
const base = (process.env.API_BASE_URL || "http://localhost:4000/api/v1").replace(/\/$/, "");
export async function getPublic<T>(path: string, live = false): Promise<T | null> {
  try {
    const response = await fetch(`${base}/${path.replace(/^\//, "")}`, {
      headers: process.env.EMMAC_API_KEY ? { "X-API-Key": process.env.EMMAC_API_KEY } : {},
      ...(live ? { cache: "no-store" as const } : { next: { revalidate: 60 } }),
    });
    if (!response.ok) return null;
    const result = (await response.json()) as ApiEnvelope<T>;
    return result.success ? result.data : null;
  } catch {
    return null;
  }
}
