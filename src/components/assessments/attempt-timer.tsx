"use client";

import { AlertTriangle, Timer } from "lucide-react";
import * as React from "react";

import { cn } from "@/lib/utils";

function formatRemaining(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  const rest = seconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(rest).padStart(2, "0")}`;
}

/**
 * Server-authoritative countdown: it starts from the API's remaining seconds and
 * never decides anything itself — the backend rejects late writes.
 */
export function AttemptTimer({
  remainingSeconds,
  onExpire,
}: {
  remainingSeconds: number | null;
  onExpire?: () => void;
}) {
  const [seconds, setSeconds] = React.useState(remainingSeconds);
  const [synced, setSynced] = React.useState(remainingSeconds);
  const expiredRef = React.useRef(false);

  // Reset from the server value during render (the documented alternative to a
  // setState effect), so a refetch never leaves a stale countdown behind.
  if (remainingSeconds !== synced) {
    setSynced(remainingSeconds);
    setSeconds(remainingSeconds);
  }

  React.useEffect(() => {
    expiredRef.current = false;
  }, [remainingSeconds]);

  React.useEffect(() => {
    if (seconds === null) return;
    if (seconds <= 0) {
      if (!expiredRef.current) {
        expiredRef.current = true;
        onExpire?.();
      }
      return;
    }
    const timer = window.setTimeout(() => setSeconds((current) => (current ?? 1) - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [seconds, onExpire]);


  if (seconds === null) {
    return (
      <p className="flex items-center gap-2 text-sm text-muted-foreground">
        <Timer className="size-4" aria-hidden />
        Untimed — submit before the closing date.
      </p>
    );
  }

  const urgent = seconds <= 300;

  return (
    <p
      className={cn(
        "flex items-center gap-2 text-sm font-medium tabular-nums",
        urgent ? "text-destructive" : "text-foreground",
      )}
      role="timer"
      aria-live="polite"
    >
      {urgent ? (
        <AlertTriangle className="size-4" aria-hidden />
      ) : (
        <Timer className="size-4" aria-hidden />
      )}
      Time remaining {formatRemaining(Math.max(0, seconds))}
    </p>
  );
}
