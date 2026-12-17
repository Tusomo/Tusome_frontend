"use client";

import { RotateCcw } from "lucide-react";
import { useEffect } from "react";

import { Button } from "@/components/ui/button";
import { describeError } from "@/lib/errors";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Server component messages are masked in production, so the digest is the
    // only link back to the matching server log line. Nothing request-scoped
    // (cookies, tokens, headers) is read or logged here.
    const { name, message, status, digest } = describeError(error);
    console.error("[smart-revision] render failed", {
      name,
      message,
      status,
      digest: digest ?? error.digest,
    });
  }, [error]);

  return (
    <div className="flex min-h-svh flex-col items-center justify-center gap-4 px-4 text-center">
      <h1 className="font-heading text-2xl font-semibold tracking-tight">
        Something went wrong
      </h1>
      <p className="max-w-sm text-sm text-muted-foreground">
        We hit an unexpected error while rendering this page. Try again, and if it
        keeps happening, sign out and back in.
      </p>
      <Button onClick={reset} variant="outline">
        <RotateCcw className="size-4" aria-hidden />
        Try again
      </Button>
    </div>
  );
}
