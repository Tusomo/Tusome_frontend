import { redirect } from "next/navigation";
import { Suspense } from "react";

import { LoadingBlock } from "@/components/console/query-state";
import { consoleHome } from "@/lib/auth/roles";
import { getConsoleUser } from "@/lib/auth/session";

export default function DashboardPage() {
  return (
    <Suspense fallback={<LoadingBlock rows={2} label="Opening your console" />}>
      <ConsoleRedirect />
    </Suspense>
  );
}

/** Legacy entry point: send each role to their console home. */
async function ConsoleRedirect() {
  const user = await getConsoleUser();
  // `(app)/layout.tsx` owns the signed-out redirect and the outage panel.
  if (!user) return null;
  return redirect(consoleHome(user.role_slugs));
}
