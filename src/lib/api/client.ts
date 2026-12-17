/** Browser client for the BFF routes under /api/auth. */
import type { ApiEnvelope } from "@/lib/api/types";

export class ApiRequestError extends Error {
  readonly status: number;
  readonly errors: Record<string, string[] | string>;

  constructor(
    message: string,
    status: number,
    errors: Record<string, string[] | string> = {},
  ) {
    super(message);
    this.name = "ApiRequestError";
    this.status = status;
    this.errors = errors;
  }
}

type RequestOptions = {
  method?: "GET" | "POST" | "PATCH" | "PUT" | "DELETE";
  body?: unknown;
  signal?: AbortSignal;
};

/** Every browser call goes through the allow-listed BFF proxy. */
export const PROXY_PREFIX = "/api/proxy";

export async function apiRequest<T>(
  path: string,
  { method = "GET", body, signal }: RequestOptions = {},
): Promise<T> {
  const isFormData = typeof FormData !== "undefined" && body instanceof FormData;

  const response = await fetch(path, {
    method,
    signal,
    credentials: "same-origin",
    headers: {
      Accept: "application/json",
      ...(body !== undefined && !isFormData
        ? { "Content-Type": "application/json" }
        : {}),
    },
    body:
      body === undefined
        ? undefined
        : isFormData
          ? (body as FormData)
          : JSON.stringify(body),
  });

  let payload: ApiEnvelope<T> | null = null;
  try {
    payload = (await response.json()) as ApiEnvelope<T>;
  } catch {
    payload = null;
  }

  if (!response.ok || !payload || payload.success === false) {
    throw new ApiRequestError(
      payload && payload.success === false
        ? payload.message
        : "Something went wrong. Please try again.",
      response.status,
      payload && payload.success === false ? payload.errors : {},
    );
  }

  return payload.data;
}

/** Calls a Django endpoint through the BFF proxy (`/api/proxy/<path>`). */
export function apiFetch<T>(
  path: string,
  options: RequestOptions = {},
): Promise<T> {
  const normalized = path.startsWith("/") ? path : `/${path}`;
  return apiRequest<T>(`${PROXY_PREFIX}${normalized}`, options);
}

/** Turns a backend file URL into something the browser can open safely. */
export function resolveMediaUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  if (/^https?:\/\//i.test(url)) return url;

  // Django hands back MEDIA_URL-prefixed paths ("/media/..."); the stream route
  // already implies that prefix, so strip it before forwarding.
  const relative = url.replace(/^\/+/, "").replace(/^media\//, "");
  return relative ? `/api/media/${relative}` : null;
}

/** Turns any thrown error into a human sentence for toasts and banners. */
export function describeError(error: unknown, fallback: string): string {
  if (error instanceof ApiRequestError) return error.message;
  if (error instanceof Error && error.message) return error.message;
  return fallback;
}

export function toFieldErrors(error: unknown): Record<string, string> {
  if (!(error instanceof ApiRequestError)) return {};

  return Object.entries(error.errors).reduce<Record<string, string>>(
    (accumulator, [field, value]) => {
      accumulator[field] = Array.isArray(value) ? value.join(" ") : String(value);
      return accumulator;
    },
    {},
  );
}

/**
 * Explains a rejected request using the API's own wording.
 *
 * The envelope's `message` already carries a single specific reason ("This file
 * is 38.5 MB; the limit …"); when several problems are reported at once the
 * first field error is the most actionable sentence to show. Use this instead of
 * `describeError` wherever a 400 is expected, so the user is never told only
 * "Validation failed.".
 */
export function describeValidationError(error: unknown, fallback: string): string {
  if (error instanceof ApiRequestError) {
    if (error.message && error.message !== "Validation failed.") return error.message;
    const first = Object.values(toFieldErrors(error)).find((value) => value.trim().length > 0);
    return first ?? error.message ?? fallback;
  }
  if (error instanceof Error && error.message) return error.message;
  return fallback;
}

