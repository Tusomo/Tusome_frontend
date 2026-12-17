"use client";

import { BarChart3 } from "lucide-react";

import { DataTable, type Column } from "@/components/console/data-table";
import { ErrorBlock, LoadingBlock } from "@/components/console/query-state";
import { StatCard } from "@/components/console/stat-card";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { AssessmentQuestionStat } from "@/lib/api/types";
import { useAssessmentAnalytics } from "@/lib/query/assessments";

const QUESTION_COLUMNS: Column<AssessmentQuestionStat>[] = [
  {
    key: "question",
    header: "Question",
    cell: (row) => <span className="line-clamp-2 max-w-md text-sm">{row.text}</span>,
  },
  {
    key: "answered",
    header: "Answered",
    cell: (row) => <span className="text-sm tabular-nums">{row.answered}</span>,
  },
  {
    key: "correct",
    header: "Correct",
    cell: (row) => <span className="text-sm tabular-nums">{row.correct}</span>,
  },
  {
    key: "average",
    header: "Avg marks",
    cell: (row) => (
      <span className="text-sm tabular-nums">
        {row.average_marks} / {row.marks}
      </span>
    ),
  },
];

/** Honest aggregate view: computed from attempts, empty states stay empty. */
export function AssessmentAnalyticsPanel({
  assessmentId,
  enabled,
}: {
  assessmentId: string;
  enabled: boolean;
}) {
  const { data, isPending, isError, refetch } = useAssessmentAnalytics(assessmentId, enabled);

  if (!enabled) return null;
  if (isPending) return <LoadingBlock rows={2} label="Loading analytics" />;
  if (isError || !data) {
    return (
      <ErrorBlock message="We could not load the analytics." onRetry={() => refetch()} />
    );
  }

  return (
    <section className="space-y-4" aria-labelledby="analytics-heading">
      <div className="flex items-center gap-2">
        <BarChart3 className="size-4 text-primary" aria-hidden />
        <h2 id="analytics-heading" className="font-heading text-lg font-semibold">
          Performance
        </h2>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Eligible students" value={data.eligible_students} />
        <StatCard label="Started" value={data.students_started} hint={`${data.students_not_started} not started`} />
        <StatCard label="Submissions" value={data.submitted} hint={`${data.awaiting_marking} awaiting marking`} />
        <StatCard
          label="Average score"
          value={`${data.average_percentage}%`}
          hint={data.marked > 0 ? `Pass rate ${data.pass_rate}%` : "No marked attempts yet"}
        />
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Score distribution</CardTitle>
        </CardHeader>
        <CardContent>
          {data.marked === 0 ? (
            <p className="text-sm text-muted-foreground">
              No marked attempts yet, so there is nothing to summarise.
            </p>
          ) : (
            <ul className="space-y-2">
              {data.score_distribution.map((band) => {
                const width =
                  data.marked > 0 ? Math.round((band.count / data.marked) * 100) : 0;
                return (
                  <li key={band.band} className="flex items-center gap-3 text-sm">
                    <span className="w-16 text-muted-foreground">{band.band}%</span>
                    <span className="h-2 flex-1 overflow-hidden rounded-full bg-muted">
                      <span
                        className="block h-full rounded-full bg-primary"
                        style={{ width: `${width}%` }}
                      />
                    </span>
                    <span className="w-10 text-right tabular-nums">{band.count}</span>
                  </li>
                );
              })}
            </ul>
          )}
        </CardContent>
      </Card>

      {data.question_stats.length > 0 ? (
        <DataTable
          columns={QUESTION_COLUMNS}
          rows={data.question_stats}
          getRowKey={(row) => row.question}
          caption="Per-question performance"
        />
      ) : null}
    </section>
  );
}
