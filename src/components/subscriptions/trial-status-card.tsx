"use client";

import { Clock } from "lucide-react";
import Link from "next/link";
import * as React from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { TrialSummary } from "@/lib/api/types";
import { formatDate } from "@/lib/format";

function countdown(totalSeconds: number): string {
  const seconds = Math.max(0, totalSeconds);
  const days = Math.floor(seconds / 86_400);
  const hours = Math.floor((seconds % 86_400) / 3_600);
  const minutes = Math.floor((seconds % 3_600) / 60);
  const rest = seconds % 60;
  if (days > 0) return `${days}d ${hours}h ${minutes}m`;
  if (hours > 0) return `${hours}h ${minutes}m ${String(rest).padStart(2, "0")}s`;
  return `${minutes}m ${String(rest).padStart(2, "0")}s`;
}

/** The running clock on a student's free trial, with the conversion call to action. */
export function TrialStatusCard({ trial }: { trial: TrialSummary }) {
  // The server sends the authoritative remaining seconds; the interval only
  // accumulates the time since that value arrived, so no state is copied from a prop.
  const [elapsed, setElapsed] = React.useState(0);

  React.useEffect(() => {
    if (!trial.timer_running || trial.seconds_remaining === null) return;
    const timer = window.setInterval(() => {
      setElapsed((value) => value + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [trial.timer_running, trial.seconds_remaining]);

  const remaining = Math.max(0, (trial.seconds_remaining ?? 0) - elapsed);

  const expired = trial.status === "expired" || remaining === 0;

  return (
    <Card className="border-t-4 border-t-primary">
      <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-3 space-y-0">
        <div className="space-y-1">
          <CardTitle className="flex items-center gap-2 text-base">
            <Clock className="size-4 text-foreground" strokeWidth={1.75} aria-hidden />
            Free trial
          </CardTitle>
          <p className="text-sm text-muted-foreground">
            {trial.subject_names || "Your trial subjects"}
            {trial.reference ? ` · ${trial.reference}` : ""}
          </p>
        </div>
        <Badge variant={expired ? "secondary" : "default"}>
          {expired
            ? trial.status === "converted"
              ? "Converted"
              : "Trial ended"
            : "Trial running"}
        </Badge>
      </CardHeader>
      <CardContent className="space-y-3 text-sm">
        {expired ? (
          <p className="text-muted-foreground">
            Your trial is over. Subscribe now to keep your class seats and resources.
          </p>
        ) : (
          <p className="flex items-center gap-2 tabular-nums">
            <Clock className="size-4 text-primary" aria-hidden />
            <span className="font-heading text-lg font-semibold">{countdown(remaining)}</span>
            <span className="text-muted-foreground">
              left{trial.expires_at ? ` · ends ${formatDate(trial.expires_at)}` : ""}
            </span>
          </p>
        )}
        {trial.status === "expired" ? (
          <Button asChild size="sm">
            <Link href="#subject-cart">Choose a paid plan</Link>
          </Button>
        ) : null}
      </CardContent>
    </Card>
  );
}
