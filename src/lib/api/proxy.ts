/**
 * Server-side allow-list proxy for the Django API.
 *
 * The browser only ever calls `/api/proxy/<path>`; this module validates the
 * path, forwards the exact body (JSON or multipart), and rotates the refresh
 * token when the access cookie has expired.
 */
import { NextResponse } from "next/server";

import { backendForward, backendRequest, type BackendResult } from "@/lib/api/backend";
import type { ApiEnvelope, TokenPair } from "@/lib/api/types";
import {
  jsonEnvelope,
  clearAuthCookies,
  setAuthCookies,
  unavailableEnvelope,
} from "@/lib/auth/route-helpers";
import { readAuthCookies } from "@/lib/auth/session";

/** Every reachable API surface, expressed as a path pattern. */
const ALLOWED_PATHS: RegExp[] = [
  /^\/me\/$/,
  /^\/me\/(student|tutor)-profile\/$/,
  /^\/me\/onboarding\/$/,
  /^\/users(\/|$)/,
  /^\/roles\/$/,
  /^\/tutors\/[0-9a-f-]+\/review\/$/,
  /^\/subjects(\/|$)/,
  /^\/topics(\/|$)/,
  /^\/tutor-subjects(\/|$)/,
  /^\/levels(\/|$)/,
  /^\/resources(\/|$)/,
  /^\/library(\/|$)/,
  /^\/whiteboards(\/|$)/,
  /^\/reports(\/|$)/,
  /^\/activity\/$/,
  /^\/plans(\/|$)/,
  /^\/billing(\/|$)/,
  /^\/subscriptions(\/|$)/,
  /^\/payments(\/|$)/,
  /^\/invoices(\/|$)/,
  /^\/classes(\/|$)/,
  /^\/timetables(\/|$)/,
  /^\/questions(\/|$)/,
  /^\/assessments(\/|$)/,
  /^\/attempts(\/|$)/,
  /^\/results(\/|$)/,
  /^\/past-papers(\/|$)/,
  /^\/marking(\/|$)/,
  /^\/notifications(\/|$)/,
  /^\/uploads(\/|$)/,
  /^\/integrations\/widgets\/[0-9a-f-]+\/launch\/$/,
];

const WRITE_METHODS = new Set(["POST", "PATCH", "PUT", "DELETE"]);

/** Mirrors `apps.accounts.authentication.SESSION_ENDED_MESSAGE`. */
const SESSION_ENDED_MESSAGE = "This session has ended. Sign in again.";

/**
 * Hard ceiling on one forwarded write.
 *
 * Without it a Django worker wedged inside a storage write leaves the browser on
 * a pending request forever — no response, no log line. The cap is generous
 * enough for a 50 MB document yet always ends the request, so the tab gets an
 * honest 503 instead of spinning. Tune with `BFF_FORWARD_TIMEOUT_MS`.
 */
const FORWARD_TIMEOUT_MS = Number(process.env.BFF_FORWARD_TIMEOUT_MS ?? 150_000);

function forbidden(message: string): NextResponse<ApiEnvelope<null>> {
  return NextResponse.json(
    { success: false, message, errors: {} },
    { status: 403 },
  );
}

/**
 * Django could not be reached at all (connection refused, DNS, timeout).
 *
 * Returning an envelope keeps the `{success, message, errors}` contract instead
 * of leaking Next.js' HTML error page, so the UI can say something truthful.
 */
function unavailable(): NextResponse<ApiEnvelope<null>> {
  return NextResponse.json(unavailableEnvelope(), { status: 503 });
}

export async function proxyToBackend(
  request: Request,
  segments: string[],
): Promise<NextResponse> {
  const method = request.method.toUpperCase() as
    | "GET"
    | "POST"
    | "PATCH"
    | "PUT"
    | "DELETE";
  if (!WRITE_METHODS.has(method) && method !== "GET") {
    return forbidden("This method is not allowed.");
  }

  const { search } = new URL(request.url);
  const rawPath = `/${segments.join("/")}`;
  const path = rawPath.endsWith("/") ? rawPath : `${rawPath}/`;

  if (!ALLOWED_PATHS.some((pattern) => pattern.test(path))) {
    return forbidden("This API path is not available through the app proxy.");
  }

  // Next route handlers impose no body-size limit, and Django streams multipart
  // uploads to temp files, so a large past paper passes through untouched. The
  // body is buffered here, though: a 50 MB document costs the web container
  // 50 MB of memory for the length of the request, and the API's
  // ``UPLOAD_MAX_DOCUMENT_MB`` validation remains the only cap.
  const bufferingStartedAt = Date.now();
  const body =
    method === "GET" || method === "DELETE"
      ? null
      : await request.arrayBuffer();
  const contentType = request.headers.get("content-type");
  const declaredLength = request.headers.get("content-length");
  // TEMP DIAGNOSTICS — remove once the production upload hang is verified fixed.
  console.log(
    `[bff] body ${method} ${path}${search} bytes=${body?.byteLength ?? 0} declared=${
      declaredLength ?? "chunked"
    } buffered_in=${Date.now() - bufferingStartedAt}ms content_type=${contentType ?? "none"}`,
  );

  const call = (accessToken?: string) =>
    backendForward<unknown>(`${path}${search}`, {
      method,
      body,
      contentType,
      accessToken,
      // Writes stream a body and can wedge inside a storage write, so they get a
      // hard cap. Reads stay signal-free so `requestWithRetry` can still ride out
      // a backend restart.
      signal: method === "GET" ? undefined : AbortSignal.timeout(FORWARD_TIMEOUT_MS),
    });

  const { access, refresh } = await readAuthCookies();
  // TEMP DIAGNOSTICS — remove once the production upload hang is verified fixed.
  console.log(`[bff] forward ${method} ${path}${search} has_token=${Boolean(access)}`);
  const forwardStartedAt = Date.now();
  let result: BackendResult<unknown>;
  try {
    result = await call(access ?? undefined);
  } catch (error) {
    // TEMP DIAGNOSTICS — remove once the production upload hang is verified fixed.
    console.error(
      `[bff] forward failed ${method} ${path}${search} after ${
        Date.now() - forwardStartedAt
      }ms`,
      error,
    );
    return unavailable();
  }
  // TEMP DIAGNOSTICS — remove once the production upload hang is verified fixed.
  console.log(
    `[bff] forward ok ${method} ${path}${search} status=${result.status} in=${
      Date.now() - forwardStartedAt
    }ms`,
  );
  let tokens: TokenPair | null = null;
  let sessionEnded = false;

  if (result.status === 401 && refresh) {
    let rotated: BackendResult<TokenPair>;
    try {
      rotated = await backendRequest<TokenPair>("/auth/refresh/", {
        method: "POST",
        body: { refresh },
      });
    } catch {
      return unavailable();
    }

    if (rotated.ok && rotated.body && rotated.body.success !== false) {
      tokens = rotated.body.data;
      try {
        result = await call(tokens.access);
      } catch {
        return unavailable();
      }
    } else {
      // The refresh token is dead: signed out elsewhere, idle too long, or
      // revoked. Drop the cookies so the next navigation lands on /login with an
      // explanation instead of retrying a token the API has already rejected.
      sessionEnded = true;
    }
  }

  if (sessionEnded && result.status === 401) {
    // Say why, rather than echoing "credentials were not provided": the tokens
    // existed, they were simply no longer valid for any session.
    const response = NextResponse.json(
      { success: false, message: SESSION_ENDED_MESSAGE, errors: {} },
      { status: 401 },
    );
    clearAuthCookies(response);
    return response;
  }

  const response = jsonEnvelope(result.body, result.status);
  if (tokens) setAuthCookies(response, tokens);
  // Defensive: if a dead refresh somehow left a non-401 result, still drop the
  // cookies so the browser cannot keep presenting a token nothing will accept.
  else if (sessionEnded) clearAuthCookies(response);
  return response;
}
