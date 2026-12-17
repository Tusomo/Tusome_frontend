"use client";

import { RotateCcw } from "lucide-react";
import { useEffect } from "react";

import { Button } from "@/components/ui/button";
import { describeError } from "@/lib/errors";

/**
 * Console-scoped boundary: the sidebar shell stays mounted and only the failed
 * page content is replaced, so one broken view never blanks the whole console.
 */
export default function ConsoleError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Server component messages are masked in production, so the digest is the
    // only link back to the server log line. Never log request-scoped data.
    const { name, message, status, digest } = describeError(error);
    console.error("[smart-revision] console render failed", {
      name,
      message,
      status,
      digest: digest ?? error.digest,
    });
  }, [error]);

  return (
    <div
      role="alert"
      className="flex flex-col items-center gap-3 rounded-lg border border-dashed border-border p-8 text-center"
    >
      <h1 className="font-heading text-lg font-semibold">This page could not be shown</h1>
      <p className="max-w-sm text-sm text-muted-foreground">
        Something in this page failed to render. Try again, or open another page from the menu.
      </p>
      <Button onClick={reset} variant="outline" size="sm">
        <RotateCcw className="size-4" aria-hidden />
        Try again
      </Button>
    </div>
  );
}
