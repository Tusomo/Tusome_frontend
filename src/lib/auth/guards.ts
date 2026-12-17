/** Server-side console guards shared by the /admin, /tutor and /student trees. */
import { redirect } from "next/navigation";

import type { User } from "@/lib/api/types";

import { consoleHome, resolveConsole, type Console } from "./roles";
import { getSession } from "./session";

/**
 * Guards a console branch.
 *
 * The session is loaded once per render pass by `getSession`, so this reuses the
 * `(app)` layout's read instead of issuing another `/me/`. When the API is
 * unreachable the guard stands down instead of throwing: `(app)/layout.tsx`
 * renders the "service unavailable" panel, and a throw here would escape into a
 * segment that panel already replaced.
 *
 * A session that *ended* (timeout, or another sign-in took the account over) is
 * not the same visitor as one who never signed in, so `/login` gets told why.
 */
export async function requireConsole(expected: Console): Promise<User | null> {
  const session = await getSession();
  if (session.state === "unavailable") return null;
  if (session.state === "ended") {
    redirect(`/login?next=/${expected}&reason=session-ended`);
  }
  if (session.state === "anonymous") redirect(`/login?next=/${expected}`);

  if (resolveConsole(session.user.role_slugs) !== expected) {
    redirect(consoleHome(session.user.role_slugs));
  }
  return session.user;
}
