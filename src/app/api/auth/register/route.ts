import type { User } from "@/lib/api/types";
import { callBackend, jsonEnvelope, readJson } from "@/lib/auth/route-helpers";

/** POST /api/auth/register — creates an account; the user signs in afterwards. */
export async function POST(request: Request) {
  const body = await readJson(request);

  const result = await callBackend<User>("/auth/register/", {
    method: "POST",
    body,
  });

  return jsonEnvelope(result.body, result.status);
}
