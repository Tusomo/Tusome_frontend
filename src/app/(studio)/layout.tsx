import type { ReactNode } from "react";

import { ConsoleServiceUnavailable } from "@/components/app/service-unavailable";
import { requireConsole } from "@/lib/auth/guards";

/**
 * Full-screen shell for immersive editors.
 *
 * The whiteboard studio owns the whole viewport — no sidebar, header or footer.
 * `requireConsole("tutor")` applies the same guard as the `(app)/tutor` branch
 * (anonymous visitors go to /login, other roles to their own console) without
 * rendering the console chrome. When Django cannot be reached the guard stands
 * down and the shared service-unavailable panel is shown instead, exactly like
 * the `(app)` layout does.
 */
export default async function StudioLayout({ children }: { children: ReactNode }) {
  const user = await requireConsole("tutor");
  if (!user) return <ConsoleServiceUnavailable />;

  return (
    <div className="flex h-dvh w-full flex-col overflow-hidden bg-background">{children}</div>
  );
}
