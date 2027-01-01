import type { ApiEnvelope } from "./types";
export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
    public code?: string,
  ) {
    super(message);
  }
}
export async function apiRequest<T>(path: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(`/api/bridge/${path.replace(/^\//, "")}`, {
    ...options,
    headers: {
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      ...options.headers,
    },
    credentials: "same-origin",
  });
  const result = (await response.json()) as ApiEnvelope<T>;
  if (!response.ok || !result.success)
    throw new ApiError(
      result.success ? "Request failed" : result.error.message,
      response.status,
      result.success ? undefined : result.error.code,
    );
  return result.data;
}
export async function sessionRequest<T>(action: string, body: object): Promise<T> {
  const response = await fetch(`/api/session/${action}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const result = (await response.json()) as ApiEnvelope<T>;
  if (!response.ok || !result.success)
    throw new ApiError(
      result.success ? "Request failed" : result.error.message,
      response.status,
      result.success ? undefined : result.error.code,
    );
  return result.data;
}
export async function getSession<T>(): Promise<T> {
  const response = await fetch("/api/session/me", { credentials: "same-origin" });
  const result = (await response.json()) as ApiEnvelope<T>;
  if (!response.ok || !result.success)
    throw new ApiError(
      result.success ? "Request failed" : result.error.message,
      response.status,
      result.success ? undefined : result.error.code,
    );
  return result.data;
}
