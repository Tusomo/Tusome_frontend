"use client";

import { Eye, EyeOff, MessageSquare, ShieldCheck } from "lucide-react";
import * as React from "react";
import { toast } from "sonner";

import { DataTable, type Column } from "@/components/console/data-table";
import { FilterBar } from "@/components/console/filter-bar";
import { FilterChips, FilterSearch, FilterSelect } from "@/components/console/filter-controls";
import { PageHeader } from "@/components/console/page-header";
import { PaginationControls } from "@/components/console/pagination-controls";
import { EmptyBlock, ErrorBlock, LoadingBlock } from "@/components/console/query-state";
import { StatCard } from "@/components/console/stat-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { describeError } from "@/lib/api/client";
import type { AdminClassComment } from "@/lib/api/types";
import { formatDate, formatDateTime } from "@/lib/format";
import {
  useClassCommentsFeed,
  useClassCommentSummary,
  useModerateClassComment,
} from "@/lib/query/classes";
import { useTutorDirectory } from "@/lib/query/reports";

const STATUS_OPTIONS = [
  { value: "all", label: "All" },
  { value: "visible", label: "Visible" },
  { value: "hidden", label: "Hidden" },
] as const;

/**
 * The programme team's view of student feedback.
 *
 * Feedback is private: neither classmates nor the tutor who taught the session can
 * read it, so this queue is the only place the notes surface. Hiding a note keeps
 * it — moderation is reversible, and the author still sees it is hidden.
 */
export function CommentsView({
  initialSearch = "",
  initialStatus = "",
}: {
  initialSearch?: string;
  initialStatus?: string;
}) {
  const [status, setStatus] = React.useState(initialStatus || "all");
  const [tutorId, setTutorId] = React.useState("all");
  const [search, setSearch] = React.useState(initialSearch);
  const [page, setPage] = React.useState(1);

  const tutors = useTutorDirectory();
  const summary = useClassCommentSummary();
  const comments = useClassCommentsFeed({
    status: status === "all" ? undefined : status,
    tutor: tutorId === "all" ? undefined : tutorId,
    search,
    page,
    page_size: 10,
  });
  const moderate = useModerateClassComment();

  const tutorOptions = [
    { value: "all", label: "All tutors" },
    ...(tutors.data ?? []).map((tutor) => ({
      value: tutor.id,
      label: tutor.full_name || tutor.email,
    })),
  ];

  const handleModerate = (row: AdminClassComment) => {
    const next = row.status === "hidden" ? "visible" : "hidden";
    moderate.mutate(
      { id: row.online_class.id, commentId: row.id, status: next },
      {
        onSuccess: () =>
          toast.success(next === "hidden" ? "Comment hidden." : "Comment restored."),
        onError: (error) => toast.error(describeError(error, "The comment was not updated.")),
      },
    );
  };

  const columns: Column<AdminClassComment>[] = [
    {
      key: "comment",
      header: "Comment",
      cell: (row) => (
        <div className="max-w-md min-w-0 space-y-1">
          <p className="line-clamp-3 text-sm whitespace-pre-line">{row.body}</p>
          <p className="truncate text-xs text-muted-foreground">{row.online_class.title}</p>
        </div>
      ),
    },
    {
      key: "student",
      header: "Student",
      className: "hidden md:table-cell",
      cell: (row) => (
        <div className="min-w-0">
          <p className="truncate text-sm">{row.student.full_name || row.student.email}</p>
          <p className="truncate text-xs text-muted-foreground">{row.student.email}</p>
        </div>
      ),
    },
    {
      key: "tutor",
      header: "Tutor",
      className: "hidden xl:table-cell",
      cell: (row) => (
        <span className="text-sm">
          {row.online_class.tutor.full_name || row.online_class.tutor.email}
        </span>
      ),
    },
    {
      key: "status",
      header: "Status",
      cell: (row) => (
        <Badge variant={row.status === "hidden" ? "outline" : "secondary"}>
          {row.status_label}
        </Badge>
      ),
    },
    {
      key: "created",
      header: "Left on",
      className: "hidden sm:table-cell",
      cell: (row) => (
        <div className="space-y-0.5">
          <p className="text-sm text-muted-foreground">{formatDate(row.created_at)}</p>
          {row.moderated_by && row.moderated_at ? (
            <p className="text-xs text-muted-foreground">
              {row.status === "hidden" ? "Hidden" : "Restored"} {formatDateTime(row.moderated_at)}
            </p>
          ) : null}
        </div>
      ),
    },
    {
      key: "actions",
      header: "Actions",
      className: "text-right",
      cell: (row) => (
        <Button
          variant={row.status === "hidden" ? "outline" : "ghost"}
          size="sm"
          disabled={moderate.isPending}
          onClick={() => handleModerate(row)}
        >
          {row.status === "hidden" ? (
            <Eye className="size-4" aria-hidden />
          ) : (
            <EyeOff className="size-4" aria-hidden />
          )}
          {row.status === "hidden" ? "Restore" : "Hide"}
        </Button>
      ),
    },
  ];

  const rows = comments.data?.results ?? [];

  return (
    <div className="space-y-4">
      <PageHeader
        eyebrow="Admin"
        title="Class comments"
        description="Feedback students leave after a class. Only the programme team reads it — never the tutor or the student's classmates."
      />

      {summary.data ? (
        <div className="grid gap-3 sm:grid-cols-3">
          <StatCard
            label="All comments"
            value={summary.data.total}
            icon={MessageSquare}
            description="Notes students left on finished classes."
          />
          <StatCard
            label="Visible"
            value={summary.data.visible}
            icon={ShieldCheck}
            tone="success"
            description="Live and unmoderated."
          />
          <StatCard
            label="Hidden"
            value={summary.data.hidden}
            icon={EyeOff}
            tone="warning"
            description="Reviewed and taken out of view; the author still sees it."
          />
        </div>
      ) : null}

      <FilterBar>
        <FilterChips
          label="Filter by status"
          value={status}
          options={STATUS_OPTIONS}
          onChange={(value) => {
            setStatus(value);
            setPage(1);
          }}
        />
        <FilterSelect
          id="comments-tutor"
          label="Filter by tutor"
          value={tutorId}
          options={tutorOptions}
          onValueChange={(value) => {
            setTutorId(value);
            setPage(1);
          }}
          className="sm:ml-auto"
        />
        <FilterSearch
          id="comments-search"
          placeholder="Comment, class or student"
          value={search}
          onChange={(value) => {
            setSearch(value);
            setPage(1);
          }}
        />
      </FilterBar>

      {comments.isPending ? <LoadingBlock rows={5} label="Loading comments" /> : null}

      {comments.isError ? (
        <ErrorBlock
          message="The comment queue could not be loaded."
          onRetry={() => comments.refetch()}
        />
      ) : null}

      {!comments.isPending && !comments.isError && rows.length === 0 ? (
        <EmptyBlock
          icon={MessageSquare}
          title="No comments yet"
          description="No student feedback matches these filters. Notes appear once a class has finished and a student writes one."
        />
      ) : null}

      {rows.length > 0 && comments.data ? (
        <>
          <DataTable
            caption="Student comments awaiting moderation"
            columns={columns}
            rows={rows}
            getRowKey={(row) => row.id}
          />
          <PaginationControls
            page={comments.data.page}
            numPages={comments.data.num_pages}
            count={comments.data.count}
            disabled={comments.isFetching}
            onPageChange={setPage}
          />
        </>
      ) : null}
    </div>
  );
}

