import { NextResponse, type NextRequest } from "next/server";

import {
  ACCESS_COOKIE,
  ACCESS_MAX_AGE,
  REFRESH_COOKIE,
  REFRESH_MAX_AGE,
  baseCookieOptions,
} from "@/lib/auth/cookies";
import type { TokenPair } from "@/lib/api/types";
import {
  demoAccessToken,
  demoUserIdFromRefresh,
  demoUserIdFromToken,
  isDemoMode,
} from "@/lib/demo/config";

const API_BASE_URL =
  process.env.API_BASE_URL ?? "http://127.0.0.1:8000/api/v1";

async function rotateRefreshToken(refresh: string): Promise<TokenPair | null> {
  try {
    const response = await fetch(`${API_BASE_URL}/auth/refresh/`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ refresh }),
      cache: "no-store",
    });

    if (!response.ok) return null;

    const payload = (await response.json()) as {
      success?: boolean;
      data?: TokenPair;
    };

    return payload.success && payload.data ? payload.data : null;
  } catch {
    return null;
  }
}

/**
 * Sends the visitor to the sign-in screen, remembering where they were headed.
 *
 * `reason` is surfaced as a notice on the login page, so a visitor whose session
 * was ended is not left guessing why they were kicked out.
 */
function redirectToLogin(
  request: NextRequest,
  reason?: "session-ended",
): NextResponse {
  const url = request.nextUrl.clone();
  const target = `${request.nextUrl.pathname}${request.nextUrl.search}`;
  url.pathname = "/login";
  url.search = "";
  if (target && target !== "/") url.searchParams.set("next", target);
  if (reason) url.searchParams.set("reason", reason);
  return NextResponse.redirect(url);
}

function persistSession(request: NextRequest, tokens: TokenPair): NextResponse {
  request.cookies.set(ACCESS_COOKIE, tokens.access);
  request.cookies.set(REFRESH_COOKIE, tokens.refresh);

  const response = NextResponse.next({ request: { headers: request.headers } });
  response.cookies.set(ACCESS_COOKIE, tokens.access, {
    ...baseCookieOptions,
    maxAge: ACCESS_MAX_AGE,
  });
  response.cookies.set(REFRESH_COOKIE, tokens.refresh, {
    ...baseCookieOptions,
    maxAge: REFRESH_MAX_AGE,
  });
  return response;
}

/**
 * Guards authenticated pages. Keeps the session alive by rotating the refresh
 * token whenever the short-lived access cookie is missing.
 */
export async function proxy(request: NextRequest) {
  const access = request.cookies.get(ACCESS_COOKIE)?.value;
  const refresh = request.cookies.get(REFRESH_COOKIE)?.value;

  if (isDemoMode()) {
    // Demo tokens are self-describing (`demo.<user-id>`), so nothing is rotated
    // against Django; a missing access cookie is re-minted from the refresh one.
    if (demoUserIdFromToken(access)) return NextResponse.next();
    const userId = demoUserIdFromRefresh(refresh);
    if (!userId) return redirectToLogin(request);
    return persistSession(request, {
      access: demoAccessToken(userId),
      refresh: refresh ?? "",
    });
  }

  if (access) return NextResponse.next();
  if (!refresh) return redirectToLogin(request);

  const tokens = await rotateRefreshToken(refresh);
  if (!tokens) {
    const response = redirectToLogin(request, "session-ended");
    response.cookies.set(ACCESS_COOKIE, "", { ...baseCookieOptions, maxAge: 0 });
    response.cookies.set(REFRESH_COOKIE, "", { ...baseCookieOptions, maxAge: 0 });
    return response;
  }

  return persistSession(request, tokens);
}

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/settings/:path*",
    "/onboarding/:path*",
    "/admin/:path*",
    "/tutor/:path*",
    "/student/:path*",
    "/classroom/:path*",
  ],
};
