import type { ReactNode } from "react";

import { requireConsole } from "@/lib/auth/guards";

/** Guarded branch; renders inside the `(app)` layout's Suspense boundary. */
export default async function TutorLayout({ children }: { children: ReactNode }) {
  await requireConsole("tutor");
  return <div className="space-y-6">{children}</div>;
}
