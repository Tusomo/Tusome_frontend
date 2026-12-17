import { callBackend, clearAuthCookies, jsonEnvelope } from "@/lib/auth/route-helpers";
import { readAuthCookies } from "@/lib/auth/session";

/**
 * POST /api/auth/logout — blacklists the refresh token and clears cookies.
 *
 * Signing out must always succeed locally: an unreachable API still ends the
 * browser session (the result of the blacklist call is reported best-effort).
 */
export async function POST() {
  const { access, refresh } = await readAuthCookies();

  const result = refresh
    ? await callBackend<null>("/auth/logout/", {
        method: "POST",
        body: { refresh },
        accessToken: access ?? undefined,
      })
    : null;

  const response = jsonEnvelope(
    result?.body ?? { success: true, message: "Signed out successfully.", data: null },
    200,
  );
  clearAuthCookies(response);
  return response;
}
