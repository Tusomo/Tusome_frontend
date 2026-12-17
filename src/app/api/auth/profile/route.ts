import { forwardWithAuth, jsonEnvelope, readJson, setAuthCookies } from "@/lib/auth/route-helpers";
import type { User } from "@/lib/api/types";

/** GET /api/auth/profile — proxy to Django /me/. */
export async function GET() {
  const { result, tokens } = await forwardWithAuth<User>("/me/");
  const response = jsonEnvelope(result.body, result.status);
  if (tokens) setAuthCookies(response, tokens);
  return response;
}

/** PATCH /api/auth/profile — updates the signed-in user's names. */
export async function PATCH(request: Request) {
  const body = await readJson(request);
  const { result, tokens } = await forwardWithAuth<User>("/me/", {
    method: "PATCH",
    body,
  });

  const response = jsonEnvelope(result.body, result.status);
  if (tokens) setAuthCookies(response, tokens);
  return response;
}
