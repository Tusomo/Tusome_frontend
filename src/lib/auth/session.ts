/** Server-side session helpers used by layouts, pages and route handlers. */
import { cookies } from "next/headers";
import { redirect, unstable_rethrow } from "next/navigation";
import { cache } from "react";

import { BackendError, BackendUnavailableError, backendFetch, isAbortError } from "@/lib/api/backend";
import type { User } from "@/lib/api/types";
import { logServerFailure } from "@/lib/errors";

import { ACCESS_COOKIE, REFRESH_COOKIE } from "./cookies";

/** Statuses that mean "this session is not valid any more", not "the API broke". */
const INVALID_SESSION_STATUSES = new Set([401, 403]);

export async function readAuthCookies(): Promise<{
  access: string | null;
  refresh: string | null;
}> {
  const store = await cookies();
  return {
    access: store.get(ACCESS_COOKIE)?.value ?? null,
    refresh: store.get(REFRESH_COOKIE)?.value ?? null,
  };
}

/**
 * Loads `/me/` once per render pass and reports the outcome as data.
 *
 * Every reader shares this memoised call, so the decisions stay local:
 * - public pages degrade to "signed out" (`getCurrentUser`), so a marketing page
 *   never turns into a 500 while Django restarts;
 * - guards surface the outage (`requireUser` → `BackendUnavailableError`),
 *   so the console renders its "service unavailable" panel instead of bouncing
 *   a genuinely signed-in visitor to /login;
 * - console components below the `(app)` guard render nothing
 *   (`getConsoleUser`), because that layout already owns the response.
 *
 * 401/403 while an auth cookie was present means the session *ended* — it timed
 * out, or the account signed in somewhere else and its `sid` no longer matches —
 * which is a different visitor from one who never signed in. Aborted requests are
 * neither: React has already discarded that render, so they are rethrown untouched.
 */
export type SessionState =
  | { state: "authenticated"; user: User }
  | { state: "ended" }
  | { state: "anonymous" }
  | { state: "unavailable" };

/** Sign-in screen for a device whose session was ended by another sign-in. */
const ENDED_LOGIN = "/login?reason=session-ended";

export const getSession = cache(async (): Promise<SessionState> => {
  const { access } = await readAuthCookies();
  // Access cookie missing: middleware normally refreshes, so treat as signed out.
  if (!access) return { state: "anonymous" };

  try {
    const user = await backendFetch<User>("/me/", { accessToken: access });
    return { state: "authenticated", user };
  } catch (error) {
    // Never swallow Next.js control flow. `unstable_rethrow` re-throws redirects,
    // notFound/unauthorized signals and dynamic-usage bailouts; converting those
    // into `null` is what turns a required dynamic render into a bogus sign-out.
    unstable_rethrow(error);

    // An aborted request says nothing about the session — the render is gone.
    if (isAbortError(error)) throw error;

    if (error instanceof BackendError && INVALID_SESSION_STATUSES.has(error.status)) {
      // A cookie was present and the API refused it: the session ended (timeout,
      // or another sign-in took the account over), it was not never-present.
      return { state: "ended" };
    }

    logServerFailure("auth.session", error);
    return { state: "unavailable" };
  }
});

/**
 * Best-effort session for public pages. Reads the auth cookies, so callers must
 * render inside a `<Suspense>` boundary (see `docs/ARCHITECTURE.md`).
 */
export async function getCurrentUser(): Promise<User | null> {
  const session = await getSession();
  return session.state === "authenticated" ? session.user : null;
}

/**
 * Session for components *below* the `(app)` layout guard. That layout already
 * redirects anonymous visitors and renders the outage panel, so these callers
 * must not throw: a throw here would escape into a segment the panel replaced.
 */
export async function getConsoleUser(): Promise<User | null> {
  const session = await getSession();
  return session.state === "authenticated" ? session.user : null;
}

/** Guards server components; a dead or missing session is sent to /login. */
export async function requireUser(): Promise<User> {
  const session = await getSession();
  if (session.state === "unavailable") throw new BackendUnavailableError();
  if (session.state === "ended") redirect(ENDED_LOGIN);
  if (session.state !== "authenticated") redirect("/login");
  return session.user;
}

export function hasRole(user: User, ...slugs: string[]): boolean {
  return user.role_slugs.some((slug) => slugs.includes(slug));
}
