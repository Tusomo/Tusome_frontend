/** Shared helpers for the BFF route handlers. */
import { NextResponse } from "next/server";

import type { BackendResult } from "@/lib/api/backend";
import {
  API_BASE_URL,
  BackendUnavailableError,
  backendRequest,
} from "@/lib/api/backend";
import type { ApiEnvelope, TokenPair } from "@/lib/api/types";
import { isDemoMode } from "@/lib/demo/config";

import {
  ACCESS_COOKIE,
  ACCESS_MAX_AGE,
  REFRESH_COOKIE,
  REFRESH_MAX_AGE,
  baseCookieOptions,
} from "./cookies";
import { readAuthCookies } from "./session";

const FALLBACK_FAILURE = {
  success: false as const,
  message: "The API returned an unexpected response.",
  errors: {},
};

const UNAVAILABLE_MESSAGE = "The API is unavailable. Please try again.";
const DEMO_HINT =
  "The API is unavailable. If you meant to run on demo data, set " +
  "NEXT_PUBLIC_DEMO_MODE=1 in .env.local and restart the server.";

const LOCAL_API = /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(?::\d+)?(\/|$)/;

/**
 * Envelope for a backend that cannot be reached at all.
 *
 * When the API points at localhost and demo mode is off, the message names the
 * flag — that is the failure people actually hit ("I started the dev server
 * without NEXT_PUBLIC_DEMO_MODE").
 */
export function unavailableEnvelope(): ApiEnvelope<never> {
  const hint = !isDemoMode() && LOCAL_API.test(API_BASE_URL);
  return {
    success: false,
    message: hint ? DEMO_HINT : UNAVAILABLE_MESSAGE,
    errors: {},
  };
}

/**
 * Maps a backend transport outage onto a `503` result.
 *
 * `backendRequest` throws `BackendUnavailableError` when Django cannot be
 * reached; letting that escape a route handler surfaces as a bare Next 500 with
 * no JSON body. Anything that is not a transport outage (aborts, redirects,
 * programming errors) is rethrown untouched.
 */
export function unavailableResult<T>(error: unknown): BackendResult<T> {
  if (!(error instanceof BackendUnavailableError)) throw error;
  return { ok: false, status: 503, body: unavailableEnvelope() };
}

/** `backendRequest` that turns an outage into a typed 503 result. */
export async function callBackend<T>(
  path: string,
  options: Parameters<typeof backendRequest>[1],
): Promise<BackendResult<T>> {
  try {
    return await backendRequest<T>(path, options);
  } catch (error) {
    return unavailableResult<T>(error);
  }
}

export function jsonEnvelope<T>(
  body: ApiEnvelope<T> | null,
  status: number,
): NextResponse<ApiEnvelope<T>> {
  return NextResponse.json(body ?? FALLBACK_FAILURE, { status });
}

export function sessionExpired(): NextResponse<ApiEnvelope<null>> {
  return NextResponse.json(
    {
      success: false,
      message: "Your session has expired. Please sign in again.",
      errors: {},
    },
    { status: 401 },
  );
}

export function setAuthCookies(
  response: NextResponse,
  tokens: { access: string; refresh: string },
): void {
  response.cookies.set(ACCESS_COOKIE, tokens.access, {
    ...baseCookieOptions,
    maxAge: ACCESS_MAX_AGE,
  });
  response.cookies.set(REFRESH_COOKIE, tokens.refresh, {
    ...baseCookieOptions,
    maxAge: REFRESH_MAX_AGE,
  });
}

export function clearAuthCookies(response: NextResponse): void {
  response.cookies.set(ACCESS_COOKIE, "", { ...baseCookieOptions, maxAge: 0 });
  response.cookies.set(REFRESH_COOKIE, "", { ...baseCookieOptions, maxAge: 0 });
}

/** Parses JSON bodies without throwing on empty/invalid payloads. */
export async function readJson(request: Request): Promise<Record<string, unknown>> {
  try {
    const body = (await request.json()) as unknown;
    return body && typeof body === "object" ? (body as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

type ForwardOptions = {
  method?: "GET" | "POST" | "PATCH" | "PUT" | "DELETE";
  body?: unknown;
};

/**
 * Calls an authenticated Django endpoint, transparently rotating the refresh
 * token when the access token has expired.
 */
export async function forwardWithAuth<T>(
  path: string,
  { method = "GET", body }: ForwardOptions = {},
): Promise<{ result: BackendResult<T>; tokens: TokenPair | null }> {
  const { access, refresh } = await readAuthCookies();

  if (access) {
    const first = await callBackend<T>(path, { method, body, accessToken: access });
    if (first.status !== 401 || !refresh) {
      return { result: first, tokens: null };
    }
  } else if (!refresh) {
    return {
      result: {
        ok: false,
        status: 401,
        body: {
          success: false,
          message: "Your session has expired. Please sign in again.",
          errors: {},
        },
      },
      tokens: null,
    };
  }

  const rotated = await callBackend<TokenPair>("/auth/refresh/", {
    method: "POST",
    body: { refresh },
  });

  // An outage while rotating is not a dead session: report it as one so an
  // unreachable Django never signs the user out.
  if (rotated.status >= 500) {
    return { result: rotated as unknown as BackendResult<T>, tokens: null };
  }

  if (!rotated.ok || !rotated.body || rotated.body.success === false) {
    return {
      result: {
        ok: false,
        status: 401,
        body: {
          success: false,
          message: "Your session has expired. Please sign in again.",
          errors: {},
        },
      },
      tokens: null,
    };
  }

  const tokens = rotated.body.data;
  const retried = await callBackend<T>(path, {
    method,
    body,
    accessToken: tokens.access,
  });

  return { result: retried, tokens };
}

