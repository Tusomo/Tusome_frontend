/** Presentation helpers for role slugs returned by the API. */

export const ROLE_LABELS: Record<string, string> = {
  super_admin: "Super admin",
  admin: "Admin",
  tutor: "Tutor",
  staff: "Staff",
  student: "Student",
};

export function formatRole(slug: string): string {
  return ROLE_LABELS[slug] ?? slug.replace(/_/g, " ");
}

export function primaryRole(roleSlugs: string[]): string {
  const order = ["super_admin", "admin", "tutor", "staff", "student"];
  const match = order.find((slug) => roleSlugs.includes(slug));
  return formatRole(match ?? roleSlugs[0] ?? "student");
}

/** Console a user lands on: administrators, tutors and everyone else. */
export type Console = "admin" | "tutor" | "student";

export function resolveConsole(roleSlugs: string[]): Console {
  if (roleSlugs.some((slug) => ["super_admin", "admin"].includes(slug))) {
    return "admin";
  }
  if (roleSlugs.includes("tutor")) return "tutor";
  return "student";
}

export function consoleHome(roleSlugs: string[]): string {
  return `/${resolveConsole(roleSlugs)}`;
}

/** Routes every signed-in role may open, whatever console it belongs to. */
const SHARED_ROUTES = ["/dashboard", "/settings"] as const;

function isWithin(path: string, prefix: string): boolean {
  return path === prefix || path.startsWith(`${prefix}/`);
}

/**
 * Post-login destination: the requested path when it belongs to the user's own
 * console (or is a shared route), otherwise their console home.
 *
 * Console layouts guard with `requireConsole`, which redirects during the render
 * of a partially-static route; honouring a foreign console path would bounce the
 * user straight back out and surface a `NEXT_REDIRECT` error in the process.
 */
export function destinationFor(roleSlugs: string[], requestedPath: string | null): string {
  const home = consoleHome(roleSlugs);
  // Reject absolute URLs and protocol-relative values such as "//evil.example".
  if (!requestedPath || !requestedPath.startsWith("/") || requestedPath.startsWith("//")) {
    return home;
  }
  if (SHARED_ROUTES.some((route) => isWithin(requestedPath, route))) return requestedPath;
  // Only students run the first-run wizard; the page redirects everyone else.
  if (home === "/student" && isWithin(requestedPath, "/onboarding")) return requestedPath;
  return isWithin(requestedPath, home) ? requestedPath : home;
}
