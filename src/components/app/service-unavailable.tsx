"use client";

import { CloudOff } from "lucide-react";
import { useRouter } from "next/navigation";

import { Button } from "@/components/ui/button";

/**
 * Shown when a session guard cannot reach Django (console layout, onboarding).
 *
 * The alternative would be worse in both directions: silently treating the
 * visitor as signed out sends a real user to /login, and letting the error
 * bubble to `error.tsx` replaces the whole page with "something went wrong"
 * for what is usually a two-second backend restart. This panel keeps the
 * static shell, says exactly what happened, and offers a retry
 * (`router.refresh()` re-runs the server render and the memoised `cache()`).
 */
export function ConsoleServiceUnavailable() {
  const router = useRouter();

  return (
    <div className="flex min-h-svh w-full items-center justify-center bg-background px-4 py-12">
      <div
        role="alert"
        className="w-full max-w-md rounded-xl border border-border bg-card p-6 text-card-foreground shadow-sm"
      >
        <CloudOff className="size-5 text-muted-foreground" aria-hidden />
        <h1 className="mt-3 font-heading text-lg font-semibold">
          We couldn&apos;t reach your workspace
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          The server didn&apos;t respond, so nothing was loaded. Nothing was lost — try again
          in a moment.
        </p>
        <Button className="mt-5" onClick={() => router.refresh()}>
          Try again
        </Button>
      </div>
    </div>
  );
}
