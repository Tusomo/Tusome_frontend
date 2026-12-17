"use client";

import { CheckCheck, ClipboardCheck, Inbox, PenLine, Timer } from "lucide-react";
import Link from "next/link";
import * as React from "react";

import { DataTable, type Column } from "@/components/console/data-table";
import { FilterBar } from "@/components/console/filter-bar";
import {
  ClearFilters,
  FilterChips,
  FilterSearch,
  FilterSelect,
} from "@/components/console/filter-controls";
import { PageHeader } from "@/components/console/page-header";
import { PaginationControls } from "@/components/console/pagination-controls";
import { EmptyBlock, ErrorBlock, LoadingBlock } from "@/components/console/query-state";
import { StatCard } from "@/components/console/stat-card";
import { AttemptStatusBadge } from "@/components/console/status-badge";
import { Button } from "@/components/ui/button";
import type { MarkingQueueRow } from "@/lib/api/types";
import { formatDateTime } from "@/lib/format";
import { useMarkingQueue, useMarkingSummary } from "@/lib/query/marking";

const STATUS_OPTIONS = [
  { value: "", label: "All" },
  { value: "submitted", label: "Not started" },
  { value: "marking_in_progress", label: "In progress" },
  { value: "awaiting_review", label: "Awaiting review" },
  { value: "graded", label: "Marked" },
] as const;

const METHOD_OPTIONS = [
  { value: "", label: "Any method" },
  { value: "online", label: "Online" },
  { value: "paper", label: "Paper" },
  { value: "hybrid", label: "Hybrid" },
] as const;

const PENDING_OPTIONS = [
  { value: "", label: "Everything" },
  { value: "true", label: "Still to mark" },
] as const;

/** The tutor's queue of submissions, with honest counts from the API. */
export function MarkingCentreView({ basePath = "/tutor/marking" }: { basePath?: string }) {
  const [page, setPage] = React.useState(1);
  const [status, setStatus] = React.useState("");
  const [method, setMethod] = React.useState("");
  const [pendingOnly, setPendingOnly] = React.useState("");
  const [search, setSearch] = React.useState("");
  const [term, setTerm] = React.useState("");

  React.useEffect(() => {
    const timer = window.setTimeout(() => {
      setTerm(search.trim());
      setPage(1);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [search]);

  const summary = useMarkingSummary();
  const { data, isPending, isError, refetch } = useMarkingQueue({
    page,
    status: status || undefined,
    method: method || undefined,
    needs_marking: pendingOnly || undefined,
    search: term || undefined,
  });

  const columns: Column<MarkingQueueRow>[] = [
    {
      key: "student",
      header: "Student",
      cell: (row) => (
        <div className="space-y-1">
          <Link href={`${basePath}/${row.id}`} className="font-medium hover:underline">
            {row.student.full_name}
          </Link>
          <p className="text-xs text-muted-foreground">
            {row.assessment.title} · attempt {row.attempt_number}
          </p>
        </div>
      ),
    },
    {
      key: "method",
      header: "Submission",
      cell: (row) => (
        <div className="space-y-1 text-sm">
          <p>{row.submission_method_label}</p>
          <p className="text-xs text-muted-foreground">
            {row.page_count} page{row.page_count === 1 ? "" : "s"}
            {row.annotation_count > 0
              ? ` · ${row.annotation_count} annotation${row.annotation_count === 1 ? "" : "s"}`
              : ""}
          </p>
        </div>
      ),
    },
    {
      key: "submitted",
      header: "Submitted",
      cell: (row) => (
        <span className="text-sm text-muted-foreground">
          {row.submitted_at ? formatDateTime(row.submitted_at) : "Not submitted"}
        </span>
      ),
    },
    {
      key: "score",
      header: "Marks",
      cell: (row) => (
        <span className="text-sm tabular-nums">
          {Number(row.score).toFixed(1)} / {Number(row.max_score).toFixed(0)}
        </span>
      ),
    },
    {
      key: "status",
      header: "Status",
      cell: (row) => <AttemptStatusBadge status={row.status} />,
    },
    {
      key: "actions",
      header: "",
      cell: (row) => (
        <Button asChild variant={row.needs_marking ? "default" : "outline"} size="sm">
          <Link href={`${basePath}/${row.id}`}>{row.needs_marking ? "Mark" : "Open"}</Link>
        </Button>
      ),
    },
  ];

  const counts = summary.data;
  const hasFilters = Boolean(status || method || pendingOnly || term);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Marking"
        title="Marking centre"
        description="Every submission you can mark, oldest waiting first. Open one to work page by page against the rubric."
      />

      {counts ? (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            label="Still to mark"
            value={counts.pending}
            hint="Submitted or in progress"
            icon={Timer}
            tone={counts.pending > 0 ? "warning" : "default"}
          />
          <StatCard label="Not started" value={counts.unstarted} icon={Inbox} />
          <StatCard label="In progress" value={counts.in_progress} icon={PenLine} />
          <StatCard
            label="Marked today"
            value={counts.completed_today}
            hint={
              counts.awaiting_publication > 0
                ? `${counts.awaiting_publication} waiting on results release`
                : undefined
            }
            icon={CheckCheck}
            tone="success"
          />
        </div>
      ) : null}

      <FilterBar>
        <FilterSearch
          id="marking-search"
          value={search}
          onChange={setSearch}
          placeholder="Search student, email or paper"
          label="Search submissions"
        />
        <FilterChips
          label="Status"
          value={status}
          options={STATUS_OPTIONS}
          onChange={(value) => {
            setStatus(value);
            setPage(1);
          }}
        />
        <FilterSelect
          id="marking-method"
          label="Submission method"
          value={method}
          options={METHOD_OPTIONS}
          onValueChange={(value) => {
            setMethod(value);
            setPage(1);
          }}
        />
        <FilterChips
          label="Scope"
          value={pendingOnly}
          options={PENDING_OPTIONS}
          onChange={(value) => {
            setPendingOnly(value);
            setPage(1);
          }}
        />
        {hasFilters ? (
          <ClearFilters
            onClear={() => {
              setStatus("");
              setMethod("");
              setPendingOnly("");
              setSearch("");
              setTerm("");
              setPage(1);
            }}
          />
        ) : null}
      </FilterBar>

      {isPending ? <LoadingBlock rows={5} label="Loading the marking queue" /> : null}
      {isError ? (
        <ErrorBlock message="We could not load the marking queue." onRetry={() => refetch()} />
      ) : null}

      {data && data.results.length === 0 ? (
        <EmptyBlock
          icon={ClipboardCheck}
          title={hasFilters ? "Nothing matches these filters" : "Nothing to mark"}
          description={
            hasFilters
              ? "Try clearing the filters or searching for another student."
              : "When a student submits work it appears here, newest submissions last."
          }
        />
      ) : null}

      {data && data.results.length > 0 ? (
        <>
          <DataTable
            columns={columns}
            rows={data.results}
            getRowKey={(row) => row.id}
            caption="Submissions waiting to be marked"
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
