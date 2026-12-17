import type { TokenPair } from "@/lib/api/types";
import {
  callBackend,
  clearAuthCookies,
  jsonEnvelope,
  setAuthCookies,
} from "@/lib/auth/route-helpers";
import { readAuthCookies } from "@/lib/auth/session";

/** POST /api/auth/refresh — rotates the pair and rewrites both cookies. */
export async function POST() {
  const { refresh } = await readAuthCookies();

  if (!refresh) {
    return jsonEnvelope(
      {
        success: false,
        message: "Your session has expired. Please sign in again.",
        errors: {},
      },
      401,
    );
  }

  const result = await callBackend<TokenPair>("/auth/refresh/", {
    method: "POST",
    body: { refresh },
  });

  // An outage is not an expired session: keep the cookies and say so.
  if (result.status >= 500) {
    return jsonEnvelope(result.body, result.status);
  }

  if (!result.ok || !result.body || result.body.success === false) {
    const response = jsonEnvelope(result.body, 401);
    clearAuthCookies(response);
    return response;
  }

  const response = jsonEnvelope(
    { success: true, message: "Session refreshed.", data: null },
    200,
  );
  setAuthCookies(response, result.body.data);
  return response;
}
