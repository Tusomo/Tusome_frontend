import type { ReactNode } from "react";
import { Suspense } from "react";
import { redirect, unstable_rethrow } from "next/navigation";

import { AppSidebar } from "@/components/app/app-sidebar";
import { ConsoleShellFallback } from "@/components/app/console-shell-fallback";
import { GlobalSearch } from "@/components/app/global-search";
import { NotificationBell } from "@/components/app/notification-bell";
import { ConsoleServiceUnavailable } from "@/components/app/service-unavailable";
import { UserMenu } from "@/components/app/user-menu";
import { ThemeToggle } from "@/components/theme-toggle";
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { BackendUnavailableError } from "@/lib/api/backend";
import type { User } from "@/lib/api/types";
import { resolveConsole } from "@/lib/auth/roles";
import { requireUser } from "@/lib/auth/session";

/**
 * Authenticated shell.
 *
 * The session cookie is read in `AuthenticatedShell`, which sits inside a
 * `<Suspense>` boundary: the sidebar skeleton streams first and the guarded
 * chrome follows. With Cache Components off (see `next.config.ts`) this route
 * renders dynamically, which is correct for a cookie-guarded console. Never add
 * `export const instant = false` here — it lets Next accept an empty prerendered
 * shell, which is what produced a production `DYNAMIC_SERVER_USAGE` 500.
 */
export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <SidebarProvider>
      <Suspense fallback={<ConsoleShellFallback />}>
        <AuthenticatedShell>{children}</AuthenticatedShell>
      </Suspense>
    </SidebarProvider>
  );
}

async function AuthenticatedShell({ children }: { children: ReactNode }) {
  // An unreachable API is not a sign-out and not a broken page. `cache()` in
  // `requireUser` memoises this call, so the pages below reuse the same result:
  // there is no second /me/ request to fail on its own.
  let user: User;
  try {
    user = await requireUser();
  } catch (error) {
    unstable_rethrow(error);
    if (error instanceof BackendUnavailableError) return <ConsoleServiceUnavailable />;
    throw error;
  }

  // Students finish the first-run wizard before they reach the console.
  const needsOnboarding =
    resolveConsole(user.role_slugs) === "student" && !user.student_profile?.is_onboarded;
  if (needsOnboarding) redirect("/onboarding");

  const consoleName = resolveConsole(user.role_slugs);
  const searchTarget =
    consoleName === "admin"
      ? "/admin/resources"
      : consoleName === "tutor"
        ? "/tutor/resources"
        : "/student/resources";

  return (
    <>
      <AppSidebar roleSlugs={user.role_slugs} />
      <SidebarInset className="bg-sr-tint">
        <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center gap-3 border-b border-border bg-background/90 px-4 backdrop-blur sm:px-6">
          <SidebarTrigger aria-label="Toggle navigation" className="-ml-1" />
          <span className="hidden h-6 w-px shrink-0 bg-border sm:block" aria-hidden />
          <div className="min-w-0 max-w-md flex-1">
            <GlobalSearch action={searchTarget} />
          </div>
          <div className="ml-auto flex shrink-0 items-center gap-1.5">
            <NotificationBell />
            <ThemeToggle />
            <UserMenu user={user} />
          </div>
        </header>

        {/* SidebarInset already renders the page's single <main> landmark. */}
        <div className="w-full flex-1 px-4 py-6 sm:px-6 lg:px-8">{children}</div>

        <footer className="border-t border-border/60 px-4 py-4 sm:px-6 lg:px-8">
          <p className="text-xs text-muted-foreground">
            Smart Revision · Notes, papers and marked feedback in one workspace.
          </p>
        </footer>
      </SidebarInset>
    </>
  );
}

