import type { ReactNode } from "react";

import { requireConsole } from "@/lib/auth/guards";

/**
 * Guarded console branch. `requireConsole` reads the session cookie, and this
 * layout renders inside the `(app)` layout's Suspense boundary, so it is part of
 * the route's dynamic hole rather than its static shell.
 */
export default async function StudentLayout({ children }: { children: ReactNode }) {
  await requireConsole("student");
  return <div className="space-y-6">{children}</div>;
}
