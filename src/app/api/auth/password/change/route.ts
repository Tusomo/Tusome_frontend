import {
  forwardWithAuth,
  jsonEnvelope,
  readJson,
  setAuthCookies,
} from "@/lib/auth/route-helpers";

/** POST /api/auth/password/change — changes the signed-in user's password. */
export async function POST(request: Request) {
  const body = await readJson(request);

  const { result, tokens } = await forwardWithAuth<null>(
    "/auth/password/change/",
    { method: "POST", body },
  );

  const response = jsonEnvelope(result.body, result.status);
  if (tokens) setAuthCookies(response, tokens);
  return response;
}
