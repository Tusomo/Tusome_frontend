import { jsonEnvelope } from "@/lib/auth/route-helpers";

/**
 * GET /api/health — liveness probe for the web tier.
 *
 * Deliberately independent of Django and of cookies: `/` redirects to `/login`
 * and `/api/auth/session` reports 401 when signed out, so neither works as a
 * container health check (Docker HEALTHCHECK, Coolify, Kubernetes).
 */
export async function GET() {
  return jsonEnvelope(
    { success: true, message: "Web is healthy.", data: { status: "ok" } },
    200,
  );
}
