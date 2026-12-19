"use client";

import { Clock } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { TrialEnrollment } from "@/lib/api/types";
import { formatDate } from "@/lib/format";
import { useTrials } from "@/lib/query/subscriptions";

function hoursLeft(row: TrialEnrollment): string {
  if (row.seconds_remaining === null) return "—";
  const hours = Math.floor(row.seconds_remaining / 3600);
  const minutes = Math.floor((row.seconds_remaining % 3600) / 60);
  return hours > 0 ? `${hours}h ${minutes}m` : `${minutes}m`;
}

/** Read-only view of trials running right now; trials need no console action. */
export function TrialLedger() {
  const active = useTrials({ status: "active", page_size: 5 });
  const rows = active.data?.results ?? [];
  if (rows.length === 0) return null;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Clock className="size-4 text-foreground" strokeWidth={1.75} aria-hidden />
          Free trials running
        </CardTitle>
        <CardDescription>
          One 48-hour, full-access trial per student. This ledger is read-only; there is
          nothing to approve or extend.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <ul className="divide-y divide-border">
          {rows.map((row) => (
            <li
              key={row.id}
              className="flex flex-wrap items-start justify-between gap-3 py-3 first:pt-0 last:pb-0"
            >
              <div className="space-y-1">
                <p className="font-medium">
                  {row.student.full_name || row.student.email}{" "}
                  <span className="text-xs text-muted-foreground">{row.reference}</span>
                </p>
                <p className="text-sm text-muted-foreground">
                  {row.subject_names} · {row.duration_hours} hour(s)
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <Badge variant="default">{row.status_label}</Badge>
                <span className="text-xs text-muted-foreground">
                  {hoursLeft(row)} left
                  {row.expires_at ? ` · ends ${formatDate(row.expires_at)}` : ""}
                </span>
              </div>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}
