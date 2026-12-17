import type { Metadata } from "next";
import { Suspense } from "react";

import { LoadingBlock } from "@/components/console/query-state";
import { getConsoleUser } from "@/lib/auth/session";
import { greetingForNow } from "@/lib/format";

import { StudentDashboardView } from "./dashboard-view";

export const metadata: Metadata = {
  title: "Student · Smart Revision",
  description: "Your revision space.",
};

export default function StudentDashboardPage() {
  return (
    <Suspense fallback={<LoadingBlock rows={4} label="Loading your revision space" />}>
      <StudentDashboardContent />
    </Suspense>
  );
}

/** Reads the session cookie, so it must render inside the Suspense boundary. */
async function StudentDashboardContent() {
  const user = await getConsoleUser();
  // `(app)/layout.tsx` owns the signed-out redirect and the outage panel.
  if (!user) return null;
  return (
    <StudentDashboardView
      firstName={user.first_name}
      initials={user.initials}
      greeting={greetingForNow()}
    />
  );
}
