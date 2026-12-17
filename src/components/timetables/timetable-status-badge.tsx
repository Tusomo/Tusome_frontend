"use client";

import { Badge } from "@/components/ui/badge";
import type { TimetableStatus } from "@/lib/api/types";

const VARIANTS: Record<TimetableStatus, "default" | "secondary" | "outline"> = {
  draft: "outline",
  published: "default",
  archived: "secondary",
};

const LABELS: Record<TimetableStatus, string> = {
  draft: "Draft",
  published: "Published",
  archived: "Archived",
};

/** Status pill for a timetable version. */
export function TimetableStatusBadge({ status }: { status: TimetableStatus }) {
  return <Badge variant={VARIANTS[status]}>{LABELS[status]}</Badge>;
}
