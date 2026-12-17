import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { ConsoleServiceUnavailable } from "@/components/app/service-unavailable";
import { LoadingBlock } from "@/components/console/query-state";
import { BackendUnavailableError } from "@/lib/api/backend";
import { consoleHome, resolveConsole } from "@/lib/auth/roles";
import { requireUser } from "@/lib/auth/session";

import { OnboardingWizard } from "./onboarding-wizard";

export const metadata: Metadata = {
  title: "Set up your revision · Smart Revision",
  description: "Pick your level so every resource fits your syllabus.",
};

export default function OnboardingPage() {
  return (
    <Suspense fallback={<LoadingBlock rows={3} label="Loading your setup" />}>
      <OnboardingContent />
    </Suspense>
  );
}

/**
 * Reads the session cookie, so it renders inside the Suspense boundary. With
 * Cache Components off (see `next.config.ts`) this route is dynamic, which is
 * what a guarded page needs.
 */
async function OnboardingContent() {
  const user = await requireUser().catch((error: unknown) => {
    // Onboarding has no console layout above it, so an API outage would otherwise
    // reach `error.tsx`. Show the same honest retry panel the console uses.
    if (error instanceof BackendUnavailableError) return null;
    throw error;
  });

  if (!user) return <ConsoleServiceUnavailable />;

  // Only first-time students run the wizard; everyone else goes to their console.
  if (resolveConsole(user.role_slugs) !== "student" || user.student_profile?.is_onboarded) {
    redirect(consoleHome(user.role_slugs));
  }

  return (
    <OnboardingWizard
      firstName={user.first_name}
      initialLevel={user.student_profile?.academic_level ?? ""}
      homeHref={consoleHome(user.role_slugs)}
    />
  );
}
