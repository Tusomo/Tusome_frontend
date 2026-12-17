/**
 * Error description and logging helpers shared by server components and the
 * client error boundary.
 *
 * Safe to import from either environment: this module deliberately pulls in no
 * server-only APIs, so it adds nothing to the browser bundle. Never pass
 * cookies, tokens or request headers into these helpers.
 */

export type FailureDetails = {
  name: string;
  message: string;
  /** HTTP status reported by the Django API, when the failure came from there. */
  status?: number;
  /** Next.js error digest, e.g. `DYNAMIC_SERVER_USAGE` or a redirect payload. */
  digest?: string;
};

/**
 * Normalises an unknown thrown value into plain, loggable fields.
 *
 * Production builds mask server component messages, so the digest is usually
 * the only thread back to the server log — always keep it.
 */
export function describeError(error: unknown): FailureDetails {
  if (error instanceof Error) {
    const meta = error as Error & { digest?: unknown; status?: unknown };
    return {
      name: error.name,
      message: error.message,
      status: typeof meta.status === "number" ? meta.status : undefined,
      digest: typeof meta.digest === "string" ? meta.digest : undefined,
    };
  }

  return { name: "UnknownError", message: String(error) };
}

const isProduction = process.env.NODE_ENV === "production";

/**
 * Emits one structured line per failed server render or API call.
 *
 * Stacks are only attached outside production so container logs stay readable.
 */
export function logServerFailure(
  stage: string,
  error: unknown,
  context: Record<string, string | number | boolean> = {},
): void {
  const details = describeError(error);
  console.error(`[smart-revision] ${stage} failed`, {
    stage,
    ...context,
    name: details.name,
    message: details.message,
    status: details.status,
    digest: details.digest,
    stack: isProduction || !(error instanceof Error) ? undefined : error.stack,
  });
}
