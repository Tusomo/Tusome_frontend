"use client";

import { ClipboardCheck } from "lucide-react";
import * as React from "react";

import { EmptyBlock, ErrorBlock, LoadingBlock } from "@/components/console/query-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import type { ClassSummary, EnrollmentStatus } from "@/lib/api/types";
import { formatClassTime } from "@/lib/format";
import { useClassRoster } from "@/lib/query/classes";

/** Read-only roster; attendance is recorded from the platform room. */
export function AttendanceDialog({ classItem }: { classItem: ClassSummary }) {
  const [open, setOpen] = React.useState(false);
  const roster = useClassRoster(classItem.id, open);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          <ClipboardCheck className="size-4" aria-hidden />
          Roster
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{classItem.title}</DialogTitle>
          <DialogDescription>
            {formatClassTime(classItem.starts_at, classItem.ends_at)} · attendance is recorded
            automatically when students join the class room.
          </DialogDescription>
        </DialogHeader>

        {roster.isPending ? <LoadingBlock rows={3} label="Loading roster" /> : null}
        {roster.isError ? (
          <ErrorBlock
            message="We could not load the roster."
            onRetry={() => void roster.refetch()}
          />
        ) : null}
        {roster.data && roster.data.results.length === 0 ? (
          <EmptyBlock
            title="No students enrolled"
            description="Nobody has enrolled in this class yet. Check back after it is announced."
          />
        ) : null}

        {roster.data && roster.data.results.length > 0 ? (
          <div className="space-y-4">
            <ul className="divide-y divide-border rounded-lg border border-border">
              {roster.data.results.map((row) => (
                <li
                  key={row.enrollment_id}
                  className="flex flex-col gap-2 p-3 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <p className="flex flex-wrap items-center gap-2 truncate text-sm font-medium">
                      {row.student.full_name || row.student.email}
                      {row.level_match ? null : (
                        // A seat taken for another level group, surfaced so the
                        // host can pace the lesson instead of finding out live.
                        <Badge variant="outline">Other level</Badge>
                      )}
                    </p>
                    <p className="truncate text-xs text-muted-foreground">{row.student.email}</p>
                  </div>
                  <AttendanceStatus status={row.status} />
                </li>
              ))}
            </ul>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                Close
              </Button>
            </div>
          </div>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

function AttendanceStatus({ status }: { status: EnrollmentStatus }) {
  if (status === "attended") return <Badge variant="secondary">Attended</Badge>;
  if (status === "no_show") return <Badge variant="destructive">No show</Badge>;
  return <Badge variant="outline">Enrolled</Badge>;
}
