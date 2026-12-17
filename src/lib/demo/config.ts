/**
 * Demo-data mode configuration.
 *
 * Kept dependency-free on purpose: the middleware (`src/proxy.ts`) bundles this
 * module for the edge runtime, so it must never pull in fixtures or fixtures'
 * imports.
 */

/** HttpOnly cookie carrying the signed-in demo account id. */
export const DEMO_USER_COOKIE = "sr_demo_user";

/** Shared password for every demo account. */
export const DEMO_PASSWORD = "Demo1234!";

export type DemoAccount = {
  id: string;
  email: string;
  /** Shorter form users tend to type; accepted by the login route too. */
  alias: string;
  label: string;
  name: string;
};

/** Deterministic UUID-shaped ids so fixtures can reference each other. */
export function demoId(sequence: number): string {
  return `10000000-0000-4000-8000-${sequence.toString().padStart(12, "0")}`;
}

export const DEMO_ACCOUNTS: DemoAccount[] = [
  {
    id: demoId(3),
    email: "student@demo.test",
    alias: "student@demo",
    label: "Student",
    name: "Sam Namara",
  },
  {
    id: demoId(2),
    email: "tutor@demo.test",
    alias: "tutor@demo",
    label: "Tutor",
    name: "David Okello",
  },
  {
    id: demoId(1),
    email: "admin@demo.test",
    alias: "admin@demo",
    label: "Administrator",
    name: "Amina Nakato",
  },
];

/** The account a browser falls back to until somebody signs in. */
export const DEMO_DEFAULT_USER_ID = DEMO_ACCOUNTS[0].id;

/** Values that switch the demo backend on; `1` is the documented one. */
const DEMO_FLAG_VALUES = new Set(["1", "true", "yes", "on"]);

function isTruthyFlag(value: string | undefined): boolean {
  return value !== undefined && DEMO_FLAG_VALUES.has(value.trim().toLowerCase());
}

/**
 * True when the app should run on the in-process demo backend.
 *
 * Next inlines `NEXT_PUBLIC_*` at build time, so the dot access below carries
 * the value the bundle was built with (and is what the browser sees). On the
 * server the live environment is consulted too — bracket access is *not*
 * inlined — so exporting `NEXT_PUBLIC_DEMO_MODE` (or `DEMO_MODE`) and starting
 * an existing build flips it without a rebuild. The browser branch never
 * touches `process.env` beyond the inlined literal, and the early return keeps
 * the edge middleware (which is a server runtime) on the same code path.
 */
export function isDemoMode(): boolean {
  if (isTruthyFlag(process.env.NEXT_PUBLIC_DEMO_MODE)) return true;
  if (typeof window !== "undefined") return false;
  const runtime = process.env as Record<string, string | undefined>;
  return (
    isTruthyFlag(runtime["NEXT_PUBLIC_DEMO_MODE"]) || isTruthyFlag(runtime["DEMO_MODE"])
  );
}

/**
 * Resolves a typed identifier (`student@demo.test`, `student@demo` or just
 * `student`) to a demo account.
 */
export function findDemoAccount(identifier: string): DemoAccount | null {
  const value = identifier.trim().toLowerCase();
  if (!value) return null;
  return (
    DEMO_ACCOUNTS.find(
      (account) =>
        account.email === value ||
        account.alias === value ||
        account.email.split("@")[0] === value ||
        account.alias.split("@")[0] === value,
    ) ?? null
  );
}

export function demoAccountById(id: string): DemoAccount | null {
  return DEMO_ACCOUNTS.find((account) => account.id === id) ?? null;
}

/**
 * Demo sessions reuse the real auth cookies so server components, the proxy and
 * the BFF routes share one code path. The access token is `demo.<user-id>`;
 * nothing signs or verifies it because demo mode never talks to Django.
 */
export const DEMO_ACCESS_PREFIX = "demo.";

export function demoAccessToken(userId: string): string {
  return `${DEMO_ACCESS_PREFIX}${userId}`;
}

export function demoUserIdFromToken(token: string | null | undefined): string | null {
  if (!token || !token.startsWith(DEMO_ACCESS_PREFIX)) return null;
  const id = token.slice(DEMO_ACCESS_PREFIX.length);
  return demoAccountById(id) ? id : null;
}

/**
 * Placeholder refresh cookie handed out in demo mode. The user id rides along so
 * `/auth/refresh/` can mint a new access token without a database.
 */
export const DEMO_REFRESH_PREFIX = "demo-refresh.";

export function demoRefreshToken(userId: string): string {
  return `${DEMO_REFRESH_PREFIX}${userId}`;
}

export function demoUserIdFromRefresh(token: string | null | undefined): string | null {
  if (!token || !token.startsWith(DEMO_REFRESH_PREFIX)) return null;
  const id = token.slice(DEMO_REFRESH_PREFIX.length);
  return demoAccountById(id) ? id : null;
}
