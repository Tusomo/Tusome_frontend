"use client";

import { CalendarDays, Info } from "lucide-react";

import { PageHeader } from "@/components/console/page-header";
import { EmptyBlock, ErrorBlock, LoadingBlock } from "@/components/console/query-state";
import { TimetableStatusBadge } from "@/components/timetables/timetable-status-badge";
import { WeeklyGrid } from "@/components/timetables/weekly-grid";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { formatDateTime } from "@/lib/format";
import { useMyTimetable } from "@/lib/query/timetables";

type PersonalTimetableViewProps = {
  eyebrow: string;
  title: string;
  description: string;
};

/** Read-only weekly grid for the signed-in student or tutor. */
export function PersonalTimetableView({ eyebrow, title, description }: PersonalTimetableViewProps) {
  const timetable = useMyTimetable();

  return (
    <div className="space-y-6">
      <PageHeader eyebrow={eyebrow} title={title} description={description} />

      {timetable.isPending ? <LoadingBlock rows={4} label="Loading your timetable" /> : null}
      {timetable.isError ? (
        <ErrorBlock
          message="We could not load your timetable."
          onRetry={() => timetable.refetch()}
        />
      ) : null}

      {timetable.data && !timetable.data.timetable ? (
        <Card>
          <CardContent className="py-4">
            <EmptyBlock
              icon={CalendarDays}
              title="No published timetable yet"
              description={
                timetable.data.reason ||
                "Your school has not published a timetable for this term, so there is nothing to show."
              }
            />
          </CardContent>
        </Card>
      ) : null}

      {timetable.data?.timetable ? (
        <Card>
          <CardHeader>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="space-y-1.5">
                <CardTitle>{timetable.data.timetable.display_name}</CardTitle>
                <CardDescription>
                  {timetable.data.timetable.term.name} · version{" "}
                  {timetable.data.timetable.version}
                  {timetable.data.timetable.published_at
                    ? ` · published ${formatDateTime(timetable.data.timetable.published_at)}`
                    : ""}
                </CardDescription>
              </div>
              <TimetableStatusBadge status={timetable.data.timetable.status} />
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            {timetable.data.filtered_by_subscription ? (
              <Alert>
                <Info className="size-4" aria-hidden />
                <AlertTitle>Some lessons are hidden</AlertTitle>
                <AlertDescription>
                  Your subscription covers part of this timetable. Renew it to see the full week.
                </AlertDescription>
              </Alert>
            ) : null}
            <WeeklyGrid
              days={timetable.data.days}
              slots={timetable.data.slots}
              entries={timetable.data.entries}
              emptyMessage={
                timetable.data.reason ||
                "No lessons have been placed for you in this timetable."
              }
            />
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
