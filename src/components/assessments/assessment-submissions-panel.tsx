"use client";

import { Inbox } from "lucide-react";
import Link from "next/link";

import { DataTable, type Column } from "@/components/console/data-table";
import { EmptyBlock, ErrorBlock, LoadingBlock } from "@/components/console/query-state";
import { AttemptStatusBadge } from "@/components/console/status-badge";
import { Button } from "@/components/ui/button";
import type { AttemptSummary } from "@/lib/api/types";
import { formatDateTime } from "@/lib/format";
import { useAssessmentSubmissions } from "@/lib/query/assessments";

/** Submissions list for one assessment, linking into the marking workspace. */
export function AssessmentSubmissionsPanel({
  assessmentId,
  enabled,
  basePath = "/tutor/assessments",
}: {
  assessmentId: string;
  enabled: boolean;
  basePath?: string;
}) {
  const { data, isPending, isError, refetch } = useAssessmentSubmissions(
    assessmentId,
    { page_size: 50 },
    enabled,
  );

  if (!enabled) return null;
  if (isPending) return <LoadingBlock rows={3} label="Loading submissions" />;
  if (isError || !data) {
    return (
      <ErrorBlock message="We could not load the submissions." onRetry={() => refetch()} />
    );
  }

  if (data.results.length === 0) {
    return (
      <EmptyBlock
        icon={Inbox}
        title="No submissions yet"
        description="Attempts appear here as soon as students start the assessment."
      />
    );
  }

  const columns: Column<AttemptSummary>[] = [
    {
      key: "student",
      header: "Student",
      cell: (row) => (
        <div className="space-y-1">
          <p className="font-medium">{row.student.full_name}</p>
          <p className="text-xs text-muted-foreground">
            Attempt {row.attempt_number} · {formatDateTime(row.started_at)}
          </p>
        </div>
      ),
    },
    {
      key: "status",
      header: "Status",
      cell: (row) => <AttemptStatusBadge status={row.status} />,
    },
    {
      key: "score",
      header: "Score",
      cell: (row) => (
        <span className="text-sm tabular-nums">
          {row.score} / {row.max_score} ({Number(row.percentage).toFixed(0)}%)
        </span>
      ),
    },
    {
      key: "actions",
      header: "",
      cell: (row) => (
        <Button asChild variant="outline" size="sm">
          <Link href={`${basePath}/${assessmentId}/submissions/${row.id}`}>
            {row.status === "submitted" ? "Mark" : "Review"}
          </Link>
        </Button>
      ),
    },
  ];

  return (
    <DataTable
      columns={columns}
      rows={data.results}
      getRowKey={(row) => row.id}
      caption="Submissions"
    />
  );
}
