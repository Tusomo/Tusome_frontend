import type { TokenPair, User } from "@/lib/api/types";
import {
  callBackend,
  clearAuthCookies,
  jsonEnvelope,
  setAuthCookies,
} from "@/lib/auth/route-helpers";
import { readAuthCookies } from "@/lib/auth/session";

/** GET /api/auth/session — returns the current user, rotating tokens if needed. */
export async function GET() {
  const { access, refresh } = await readAuthCookies();

  if (access) {
    const me = await callBackend<User>("/me/", { accessToken: access });
    if (me.ok && me.body && me.body.success) {
      return jsonEnvelope(me.body, 200);
    }
    // A backend outage is not a stale token: answer 503 and keep the cookies.
    if (me.status >= 500) {
      return jsonEnvelope(me.body, me.status);
    }
  }

  if (!refresh) {
    return jsonEnvelope(
      {
        success: false,
        message: "You are not signed in.",
        errors: {},
      },
      401,
    );
  }

  const rotated = await callBackend<TokenPair>("/auth/refresh/", {
    method: "POST",
    body: { refresh },
  });

  // An outage while rotating is not an expired session: keep the cookies.
  if (rotated.status >= 500) {
    return jsonEnvelope(rotated.body, rotated.status);
  }

  if (!rotated.ok || !rotated.body || rotated.body.success === false) {
    const response = jsonEnvelope(
      {
        success: false,
        message: "Your session has expired. Please sign in again.",
        errors: {},
      },
      401,
    );
    clearAuthCookies(response);
    return response;
  }

  const me = await callBackend<User>("/me/", {
    accessToken: rotated.body.data.access,
  });

  if (me.status >= 500) {
    const response = jsonEnvelope(me.body, me.status);
    setAuthCookies(response, rotated.body.data);
    return response;
  }

  if (!me.ok || !me.body || me.body.success === false) {
    const response = jsonEnvelope(
      {
        success: false,
        message: "Your session has expired. Please sign in again.",
        errors: {},
      },
      401,
    );
    clearAuthCookies(response);
    return response;
  }

  const response = jsonEnvelope(me.body, 200);
  setAuthCookies(response, rotated.body.data);
  return response;
}
