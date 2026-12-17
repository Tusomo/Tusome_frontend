"use client";

import { Trophy } from "lucide-react";
import Link from "next/link";
import * as React from "react";

import { DataTable, type Column } from "@/components/console/data-table";
import { PaginationControls } from "@/components/console/pagination-controls";
import { EmptyBlock, ErrorBlock, LoadingBlock } from "@/components/console/query-state";
import { AttemptStatusBadge } from "@/components/console/status-badge";
import { StudentPageHero } from "@/components/student/student-page-hero";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { AttemptSummary } from "@/lib/api/types";
import { formatDateTime } from "@/lib/format";
import { useResults } from "@/lib/query/assessments";

/** Tinted score pill; the pass mark is reflected by the green accent. */
function ScorePill({ row }: { row: AttemptSummary }) {
  const percentage = Math.round(Number(row.percentage));
  return (
    <div className="flex items-center gap-2">
      <Badge
        variant="outline"
        className={
          row.passed
            ? "border-sr-green/40 bg-sr-green/15 text-foreground tabular-nums"
            : "border-sr-orange/40 bg-sr-orange/15 text-foreground tabular-nums"
        }
      >
        {percentage}%
      </Badge>
      <span className="text-sm tabular-nums text-muted-foreground">
        {row.score} / {row.max_score}
      </span>
    </div>
  );
}


export function StudentResultsView() {
  const [page, setPage] = React.useState(1);
  const results = useResults({ page });

  const columns: Column<AttemptSummary>[] = [
    {
      key: "assessment",
      header: "Assessment",
      cell: (row) => (
        <div className="space-y-1">
          <p className="font-medium">{row.assessment.title}</p>
          <p className="text-xs text-muted-foreground">
            {row.assessment.kind_label} · {row.assessment.subject.name}
          </p>
        </div>
      ),
    },
    {
      key: "score",
      header: "Score",
      cell: (row) => <ScorePill row={row} />,
    },
    {
      key: "outcome",
      header: "Outcome",
      cell: (row) => (
        <span className={row.passed ? "text-sm text-primary" : "text-sm text-muted-foreground"}>
          {row.passed ? "Passed" : "Below pass mark"}
        </span>
      ),
    },
    {
      key: "status",
      header: "Status",
      cell: (row) => <AttemptStatusBadge status={row.status} />,
    },
    {
      key: "submitted",
      header: "Submitted",
      cell: (row) => (
        <span className="text-sm text-muted-foreground">{formatDateTime(row.submitted_at)}</span>
      ),
    },
    {
      key: "actions",
      header: "",
      cell: (row) => (
        <Button asChild variant="outline" size="sm">
          <Link href={`/student/results/${row.assessment.id}`}>Review</Link>
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <StudentPageHero
        eyebrow="Student"
        title="Results"
        description="Every attempt your tutors have released, with the marks and feedback they gave."
        icon={Trophy}
        stats={
          results.data
            ? [{ label: "Released results", value: String(results.data.count) }]
            : undefined
        }
      />

      {results.isPending ? <LoadingBlock rows={4} label="Loading results" /> : null}
      {results.isError ? (
        <ErrorBlock message="We could not load your results." onRetry={() => results.refetch()} />
      ) : null}

      {results.data && results.data.results.length === 0 ? (
        <EmptyBlock
          icon={Trophy}
          title="No results yet"
          description="Once an assessment you sat is marked and released, it appears here."
        />
      ) : null}

      {results.data && results.data.results.length > 0 ? (
        <>
          <DataTable
            columns={columns}
            rows={results.data.results}
            getRowKey={(row) => row.id}
            caption="Released results"
          />
          <PaginationControls
            page={results.data.page}
            numPages={results.data.num_pages}
            count={results.data.count}
            onPageChange={setPage}
          />
        </>
      ) : null}
    </div>
  );
}
