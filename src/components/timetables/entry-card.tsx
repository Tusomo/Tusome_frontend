"use client";

import { Ban, MapPin, UserRound } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import type { TimetableGridEntry } from "@/lib/api/types";
import { cn } from "@/lib/utils";

type EntryCardProps = {
  entry: TimetableGridEntry;
  className?: string;
  /** Lessons in the admin builder are clickable; personal views are not. */
  interactive?: boolean;
};

/** One lesson as it appears inside a weekly grid cell. */
export function EntryCard({ entry, className, interactive = false }: EntryCardProps) {
  const cancelled = entry.status === "cancelled";
  const teacher = entry.change?.substitute_teacher ?? entry.teacher;
  const classroom = entry.change?.replacement_classroom ?? entry.classroom;

  return (
    <div
      className={cn(
        "w-full space-y-1 rounded-md border border-border bg-card p-2 text-left text-xs",
        cancelled && "border-destructive/40 bg-destructive/5",
        interactive && "transition-colors hover:border-primary/60 hover:bg-accent/60",
        className,
      )}
    >
      <div className="flex items-start justify-between gap-1">
        <span className="font-medium text-foreground">{entry.subject.name}</span>
        <span className="shrink-0 text-muted-foreground">{entry.level.name}</span>
      </div>
      <p className="flex items-center gap-1 text-muted-foreground">
        <UserRound className="size-3 shrink-0" aria-hidden />
        <span className="truncate">{teacher.full_name}</span>
      </p>
      {classroom ? (
        <p className="flex items-center gap-1 text-muted-foreground">
          <MapPin className="size-3 shrink-0" aria-hidden />
          <span className="truncate">{classroom.name}</span>
        </p>
      ) : null}
      {entry.lesson_type !== "regular" ? (
        <Badge variant="outline" className="font-normal">
          {entry.lesson_type_label}
        </Badge>
      ) : null}
      {cancelled ? (
        <p className="flex items-center gap-1 font-medium text-destructive">
          <Ban className="size-3 shrink-0" aria-hidden />
          Cancelled
        </p>
      ) : null}
      {entry.change && entry.change.kind !== "cancelled" ? (
        <p className="text-muted-foreground">{entry.change.label}</p>
      ) : null}
      {entry.change?.note ? (
        <p className="text-muted-foreground italic">{entry.change.note}</p>
      ) : null}
    </div>
  );
}
