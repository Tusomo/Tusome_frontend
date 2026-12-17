import { LoadingBlock } from "@/components/console/query-state";
import { SidebarInset } from "@/components/ui/sidebar";
import { Skeleton } from "@/components/ui/skeleton";

/**
 * Static chrome for the console shell.
 *
 * Rendered as the `<Suspense>` fallback in `(app)/layout.tsx` while the session
 * cookie is read. It mirrors the real shell's geometry so streaming in the
 * authenticated chrome does not shift the layout.
 */
export function ConsoleShellFallback() {
  return (
    <SidebarInset className="bg-sr-tint">
      <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center gap-3 border-b border-border bg-background/90 px-4 backdrop-blur sm:px-6">
        <Skeleton className="size-7 rounded-md" />
        <span className="hidden h-6 w-px bg-border sm:block" aria-hidden />
        <Skeleton className="h-9 w-full max-w-md rounded-md" />
        <div className="ml-auto flex items-center gap-1.5">
          <Skeleton className="size-8 rounded-md" />
          <Skeleton className="size-8 rounded-md" />
          <Skeleton className="size-8 rounded-full" />
        </div>
      </header>

      <div className="w-full flex-1 px-4 py-6 sm:px-6 lg:px-8">
        <LoadingBlock rows={4} label="Loading your workspace" />
      </div>
    </SidebarInset>
  );
}
