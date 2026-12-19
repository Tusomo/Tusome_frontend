import { AppLogoLoader } from "@/components/app/app-logo-loader";
import { DashboardSkeleton } from "@/components/console/query-state";
import { SidebarInset } from "@/components/ui/sidebar";
import { Skeleton } from "@/components/ui/skeleton";

/**
 * Static chrome for the console shell while the session cookie resolves.
 * Displays the centered Tusome logo loader above a W3Schools-style dashboard skeleton.
 */
export function ConsoleShellFallback() {
  return (
    <SidebarInset className="bg-sr-tint">
      <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center gap-3 border-b border-border bg-background px-4 sm:px-6">
        <Skeleton className="size-7 rounded-md" />
        <span className="hidden h-6 w-px bg-border sm:block" aria-hidden />
        <Skeleton className="h-9 w-full max-w-md rounded-full" />
        <div className="ml-auto flex items-center gap-2">
          <Skeleton className="size-8 rounded-md" />
          <Skeleton className="size-8 rounded-md" />
          <Skeleton className="size-8 rounded-full" />
        </div>
      </header>

      <div className="w-full flex-1 space-y-6 px-4 py-6 sm:px-6 lg:px-8">
        <AppLogoLoader label="Loading your workspace" className="py-6" />
        <DashboardSkeleton />
      </div>
    </SidebarInset>
  );
}
