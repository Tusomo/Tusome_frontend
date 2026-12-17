"use client";

import { ClipboardList } from "lucide-react";
import Link from "next/link";
import * as React from "react";

import { AssessmentFormDialog } from "@/components/assessments/assessment-form-dialog";
import { DataTable, type Column } from "@/components/console/data-table";
import { FilterBar } from "@/components/console/filter-bar";
import { FilterChips, FilterSearch } from "@/components/console/filter-controls";
import { PageHeader } from "@/components/console/page-header";
import { PaginationControls } from "@/components/console/pagination-controls";
import { EmptyBlock, ErrorBlock, LoadingBlock } from "@/components/console/query-state";
import { AssessmentStatusBadge } from "@/components/console/status-badge";
import { Button } from "@/components/ui/button";
import type { AssessmentSummary } from "@/lib/api/types";
import { formatDateTime } from "@/lib/format";
import { useAssessments } from "@/lib/query/assessments";

const STATUS_OPTIONS = [
  { value: "", label: "All" },
  { value: "draft", label: "Drafts" },
  { value: "published", label: "Published" },
  { value: "closed", label: "Closed" },
  { value: "archived", label: "Archived" },
] as const;

export function AssessmentManagementView({ scope }: { scope: "tutor" | "admin" }) {
  const isTutor = scope === "tutor";
  const [page, setPage] = React.useState(1);
  const [status, setStatus] = React.useState<(typeof STATUS_OPTIONS)[number]["value"]>("");
  const [search, setSearch] = React.useState("");
  const [term, setTerm] = React.useState("");

  React.useEffect(() => {
    const timer = window.setTimeout(() => {
      setTerm(search.trim());
      setPage(1);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [search]);

  const { data, isPending, isError, refetch } = useAssessments({
    page,
    status: status || undefined,
    search: term || undefined,
  });

  const columns: Column<AssessmentSummary>[] = [
    {
      key: "title",
      header: "Assessment",
      cell: (row) => (
        <div className="space-y-1">
          <Link
            href={`${isTutor ? "/tutor/assessments" : "/admin/assessments"}/${row.id}`}
            className="font-medium hover:underline"
          >
            {row.title}
          </Link>
          <p className="text-xs text-muted-foreground">
            {row.kind_label} · {row.subject.name}
            {row.topic ? ` · ${row.topic.title}` : ""}
          </p>
        </div>
      ),
    },
    {
      key: "window",
      header: "Window",
      cell: (row) => (
        <div className="space-y-1 text-sm">
          <p>{formatDateTime(row.opens_at)}</p>
          <p className="text-xs text-muted-foreground">closes {formatDateTime(row.closes_at)}</p>
        </div>
      ),
    },
    {
      key: "content",
      header: "Questions",
      cell: (row) => (
        <span className="text-sm tabular-nums">
          {row.question_count} · {row.total_marks} marks
        </span>
      ),
    },
    {
      key: "attempts",
      header: "Attempts",
      cell: (row) => <span className="text-sm tabular-nums">{row.attempt_count}</span>,
    },
    {
      key: "status",
      header: "Status",
      cell: (row) => <AssessmentStatusBadge status={row.window_state} />,
    },
    {
      key: "actions",
      header: "",
      cell: (row) => (
        <Button asChild variant="outline" size="sm">
          <Link href={`${isTutor ? "/tutor/assessments" : "/admin/assessments"}/${row.id}`}>
            Open
          </Link>
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={isTutor ? "Tutor" : "Admin"}
        title="Assessments"
        description={
          isTutor
            ? "Build quizzes and assignments, release them to your students and mark submissions."
            : "Every assessment on the platform, with its questions, audience and results."
        }
        actions={isTutor ? <AssessmentFormDialog /> : null}
      />

      <FilterBar>
        <FilterSearch
          id="assessment-search"
          value={search}
          onChange={setSearch}
          placeholder="Search title, subject or tutor"
          label="Search assessments"
        />
        <FilterChips
          label="Status"
          value={status}
          options={STATUS_OPTIONS}
          onChange={(value) => {
            setStatus(value as (typeof STATUS_OPTIONS)[number]["value"]);
            setPage(1);
          }}
        />
      </FilterBar>

      {isPending ? <LoadingBlock rows={4} label="Loading assessments" /> : null}
      {isError ? (
        <ErrorBlock message="We could not load the assessments." onRetry={() => refetch()} />
      ) : null}

      {data && data.results.length === 0 ? (
        <EmptyBlock
          icon={ClipboardList}
          title="No assessments yet"
          description={
            isTutor
              ? "Create a draft, add questions from your bank, then publish it."
              : "Nothing matches this filter."
          }
        />
      ) : null}

      {data && data.results.length > 0 ? (
        <>
          <DataTable
            columns={columns}
            rows={data.results}
            getRowKey={(row) => row.id}
            caption="Assessments"
          />
          <PaginationControls
            page={data.page}
            numPages={data.num_pages}
            count={data.count}
            onPageChange={setPage}
          />
        </>
      ) : null}
    </div>
  );
}
