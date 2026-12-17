import type { LoginResult, User } from "@/lib/api/types";
import {
  callBackend,
  jsonEnvelope,
  readJson,
  setAuthCookies,
} from "@/lib/auth/route-helpers";

/** POST /api/auth/login — proxy to Django and keep JWTs in httpOnly cookies. */
export async function POST(request: Request) {
  const body = await readJson(request);

  const result = await callBackend<LoginResult>("/auth/login/", {
    method: "POST",
    body,
  });

  if (!result.ok || !result.body || result.body.success === false) {
    return jsonEnvelope(result.body, result.status);
  }

  const { access, refresh, user } = result.body.data;
  const response = jsonEnvelope<User>(
    { success: true, message: result.body.message, data: user },
    200,
  );
  setAuthCookies(response, { access, refresh });
  return response;
}
