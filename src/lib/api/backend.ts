/**
 * Server-only HTTP client for the Django API.
 *
 * The browser never talks to Django directly: Next.js route handlers proxy
 * every call so JWT tokens stay inside httpOnly cookies.
 */
import { unstable_rethrow } from "next/navigation";

import type { ApiEnvelope } from "@/lib/api/types";
import { isDemoMode } from "@/lib/demo/config";
import { demoForward, demoRequest } from "@/lib/demo/router";
import { logServerFailure } from "@/lib/errors";

export const API_BASE_URL =
  process.env.API_BASE_URL ?? "http://127.0.0.1:8000/api/v1";

export class BackendError extends Error {
  readonly status: number;
  readonly errors: Record<string, string[] | string>;

  constructor(
    message: string,
    status: number,
    errors: Record<string, string[] | string> = {},
  ) {
    super(message);
    this.name = "BackendError";
    this.status = status;
    this.errors = errors;
  }
}

/**
 * Raised when Django could not be reached at all (connection refused/reset,
 * timeout) or answered with 5xx.
 *
 * It is deliberately *not* a statement about the session: an unreachable API
 * must never sign a user out, and it must never be reported as a broken page
 * either — the console renders a retry panel for it.
 */
export class BackendUnavailableError extends BackendError {
  constructor(message = "The API is unavailable. Please try again.") {
    super(message, 503);
    this.name = "BackendUnavailableError";
  }
}

/** Socket-level failures that are worth one retry on an idempotent read. */
const UNREACHABLE_CODES = new Set([
  "ECONNREFUSED",
  "ECONNRESET",
  "EHOSTUNREACH",
  "ENETUNREACH",
  "ENOTFOUND",
  "EAI_AGAIN",
  "ETIMEDOUT",
  "EPIPE",
  "UND_ERR_CONNECT_TIMEOUT",
  "UND_ERR_HEADERS_TIMEOUT",
  "UND_ERR_BODY_TIMEOUT",
  "UND_ERR_SOCKET",
  "UND_ERR_CLOSED",
]);

const RETRY_DELAY_MS = 120;

/** Walks `error.cause` (undici nests the real reason one or two levels down). */
function* errorChain(error: unknown): Generator<unknown> {
  let current: unknown = error;
  for (let depth = 0; depth < 5 && current !== null && current !== undefined; depth += 1) {
    yield current;
    current = (current as { cause?: unknown }).cause;
  }
}

/**
 * True for aborted requests. React discards an aborted render, so callers must
 * let these through untouched: turning one into `null` would fake a sign-out and
 * turning one into an `Error` would paint an error page over a discarded render.
 */
export function isAbortError(error: unknown): boolean {
  for (const link of errorChain(error)) {
    const name = (link as { name?: unknown }).name;
    if (name === "AbortError" || name === "ResponseAborted") return true;
  }
  return false;
}

/** True when the request never reached Django (Django down, restarting, DNS). */
export function isUnreachableError(error: unknown): boolean {
  for (const link of errorChain(error)) {
    const code = (link as { code?: unknown }).code;
    if (typeof code === "string" && UNREACHABLE_CODES.has(code)) return true;
    const message = (link as { message?: unknown }).message;
    if (typeof message === "string" && message.includes("fetch failed")) return true;
  }
  return false;
}

/**
 * One `fetch`, plus a single short retry for an unreachable API.
 *
 * `python manage.py runserver` restarts on every backend save and drops the
 * listener for a moment; without this, an unlucky page load during a backend
 * edit looks like an outage. Writes are never retried (a replayed POST is not
 * safe) and neither are caller-aborted requests.
 */
async function requestWithRetry(
  url: string,
  init: RequestInit,
  retryable: boolean,
): Promise<Response> {
  try {
    return await fetch(url, init);
  } catch (error) {
    if (!retryable || isAbortError(error) || !isUnreachableError(error)) throw error;
    await new Promise((resolve) => setTimeout(resolve, RETRY_DELAY_MS));
    return await fetch(url, init);
  }
}

/**
 * Normalises a transport rejection: aborts pass through, outages become typed.
 *
 * Next reuses rejected `fetch` calls for its own signals — during a partial
 * prerender a still-pending fetch is rejected with `HANGING_PROMISE_REJECTION`
 * once the static shell is complete. Wrapping those into an outage would report
 * a healthy page as broken (and hide the bailout from React), so they are
 * rethrown first, exactly like redirects and dynamic-usage errors.
 */
function toTransportError(error: unknown, path: string, method: string): unknown {
  unstable_rethrow(error);
  if (isAbortError(error)) return error;
  logServerFailure("api.request", error, { path, method });
  return new BackendUnavailableError();
}

export type BackendResult<T> = {
  ok: boolean;
  status: number;
  body: ApiEnvelope<T> | null;
};

type BackendRequestOptions = {
  method?: "GET" | "POST" | "PATCH" | "PUT" | "DELETE";
  body?: unknown;
  accessToken?: string;
  headers?: Record<string, string>;
  signal?: AbortSignal;
};

export async function backendRequest<T>(
  path: string,
  { method = "GET", body, accessToken, headers, signal }: BackendRequestOptions = {},
): Promise<BackendResult<T>> {
  if (isDemoMode()) {
    // The in-process router answers synchronously; aborts are honoured by the
    // caller dropping the result, exactly as a discarded fetch would be.
    if (signal?.aborted) throw signal.reason ?? new Error("The request was aborted.");
    return demoRequest<T>(path, { method, body, accessToken }) as BackendResult<T>;
  }

  const init: RequestInit = {
    method,
    cache: "no-store",
    signal,
    headers: {
      Accept: "application/json",
      ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
      ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
      ...headers,
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  };

  let response: Response;
  try {
    response = await requestWithRetry(
      `${API_BASE_URL}${path}`,
      init,
      method === "GET" && signal === undefined,
    );
  } catch (error) {
    throw toTransportError(error, path, method);
  }

  let parsed: ApiEnvelope<T> | null = null;
  try {
    parsed = (await response.json()) as ApiEnvelope<T>;
  } catch {
    parsed = null;
  }

  return { ok: response.ok, status: response.status, body: parsed };
}

type RawForwardOptions = {
  method?: "GET" | "POST" | "PATCH" | "PUT" | "DELETE";
  body?: BodyInit | null;
  contentType?: string | null;
  accessToken?: string;
  signal?: AbortSignal;
};

/**
 * Forwards an already-encoded body (JSON string or multipart form data) to
 * Django without re-serialising it. Used by the BFF proxy route.
 */
export async function backendForward<T>(
  path: string,
  { method = "GET", body, contentType, accessToken, signal }: RawForwardOptions = {},
): Promise<BackendResult<T>> {
  if (isDemoMode()) {
    if (signal?.aborted) throw signal.reason ?? new Error("The request was aborted.");
    // The BFF hands over the raw request body; decode it so the router can read
    // JSON or form fields exactly like a Django view would.
    const decoded =
      body instanceof ArrayBuffer
        ? new TextDecoder().decode(body)
        : body instanceof Uint8Array
          ? new TextDecoder().decode(body)
          : body;
    return demoForward<T>(path, {
      method,
      body: decoded,
      contentType,
      accessToken,
    }) as BackendResult<T>;
  }

  const headers: Record<string, string> = { Accept: "application/json" };
  if (contentType) headers["Content-Type"] = contentType;
  if (accessToken) headers.Authorization = `Bearer ${accessToken}`;

  const init: RequestInit = {
    method,
    cache: "no-store",
    signal,
    headers,
    body: body ?? undefined,
  };

  let response: Response;
  try {
    response = await requestWithRetry(
      `${API_BASE_URL}${path}`,
      init,
      method === "GET" && signal === undefined,
    );
  } catch (error) {
    throw toTransportError(error, path, method);
  }

  let parsed: ApiEnvelope<T> | null = null;
  try {
    parsed = (await response.json()) as ApiEnvelope<T>;
  } catch {
    parsed = null;
  }

  return { ok: response.ok, status: response.status, body: parsed };
}

/** Unwraps `{success, data}` or throws a typed error for the caller. */
export async function backendFetch<T>(
  path: string,
  options: BackendRequestOptions = {},
): Promise<T> {
  const { ok, status, body } = await backendRequest<T>(path, options);

  if (!ok || !body || body.success === false) {
    const message =
      body && body.success === false
        ? body.message
        : "The API is unavailable. Please try again.";
    // A 5xx is an outage, not a rejected input: let callers degrade instead of
    // reporting a broken page (the console renders a retry panel for it).
    if (status >= 500) throw new BackendUnavailableError(message);
    throw new BackendError(
      message,
      status,
      body && body.success === false ? body.errors : {},
    );
  }

  return body.data;
}
