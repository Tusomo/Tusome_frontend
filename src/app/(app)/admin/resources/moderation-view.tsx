"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Eye, ShieldCheck, XCircle } from "lucide-react";
import * as React from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { DataTable, type Column } from "@/components/console/data-table";
import { FilterBar } from "@/components/console/filter-bar";
import { FilterChips, FilterSearch, FilterSelect } from "@/components/console/filter-controls";
import { PageHeader } from "@/components/console/page-header";
import { PaginationControls } from "@/components/console/pagination-controls";
import { EmptyBlock, ErrorBlock, LoadingBlock } from "@/components/console/query-state";
import { ResourcePreview } from "@/components/console/resource-preview";
import { ResourceStatusBadge } from "@/components/console/status-badge";
import { FormError } from "@/components/forms/form-error";
import { SubmitButton } from "@/components/forms/submit-button";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { describeError } from "@/lib/api/client";
import type { ResourceSummary } from "@/lib/api/types";
import { formatDate } from "@/lib/format";
import { useSubjects } from "@/lib/query/academics";
import { useResources, useReviewResource } from "@/lib/query/resources";
import { reviewNoteSchema, type ReviewNoteValues } from "@/lib/validation/console";

const STATUS_OPTIONS = [
  { value: "all", label: "All" },
  { value: "pending", label: "In review" },
  { value: "published", label: "Published" },
  { value: "rejected", label: "Rejected" },
  { value: "draft", label: "Drafts" },
];

function RejectDialog({
  resource,
  onReject,
  pending,
}: {
  resource: ResourceSummary;
  onReject: (note: string) => void;
  pending: boolean;
}) {
  const [open, setOpen] = React.useState(false);
  const form = useForm<ReviewNoteValues>({
    resolver: zodResolver(reviewNoteSchema),
    defaultValues: { note: "" },
  });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          <XCircle className="size-4" aria-hidden />
          Reject
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Reject “{resource.title}”</DialogTitle>
          <DialogDescription>
            The tutor sees this note, so explain exactly what needs fixing.
          </DialogDescription>
        </DialogHeader>
        <form
          className="space-y-4"
          noValidate
          onSubmit={form.handleSubmit((values) => {
            onReject(values.note);
            setOpen(false);
            form.reset();
          })}
        >
          <FormError message={form.formState.errors.root?.message} title="Could not reject" />
          <div className="space-y-1">
            <label htmlFor={`reject-${resource.id}`} className="text-sm font-medium">
              Reason
            </label>
            <Textarea
              id={`reject-${resource.id}`}
              rows={4}
              aria-invalid={Boolean(form.formState.errors.note)}
              aria-describedby={
                form.formState.errors.note ? `reject-${resource.id}-error` : undefined
              }
              {...form.register("note")}
            />
            {form.formState.errors.note ? (
              <p id={`reject-${resource.id}-error`} className="text-sm text-destructive">
                {form.formState.errors.note.message}
              </p>
            ) : null}
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <SubmitButton pending={pending} variant="destructive">
              Reject resource
            </SubmitButton>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function ModerationView({
  initialSearch = "",
  initialStatus = "",
}: {
  initialSearch?: string;
  initialStatus?: string;
}) {
  // A header search should look across every status, not only the review queue.
  const [status, setStatus] = React.useState(
    initialStatus || (initialSearch ? "all" : "pending"),
  );
  const [subjectId, setSubjectId] = React.useState("all");
  const [search, setSearch] = React.useState(initialSearch);
  const [page, setPage] = React.useState(1);

  const subjects = useSubjects({ page_size: 100, is_active: true });
  const resources = useResources({
    status: status === "all" ? undefined : status,
    subject: subjectId === "all" ? undefined : subjectId,
    search,
    page,
    page_size: 10,
    ordering: "-created_at",
  });
  const review = useReviewResource();

  const subjectOptions = [
    { value: "all", label: "All subjects" },
    ...(subjects.data?.results ?? []).map((subject) => ({
      value: subject.id,
      label: subject.name,
    })),
  ];

  const handleReview = (
    id: string,
    action: "publish" | "reject" | "unpublish",
    note?: string,
  ) => {
    review.mutate(
      { id, action, note },
      {
        onSuccess: (resource) => {
          toast.success(
            action === "publish"
              ? `“${resource.title}” is now published.`
              : action === "reject"
                ? `“${resource.title}” was rejected.`
                : `“${resource.title}” was moved back to drafts.`,
          );
        },
        onError: (error) =>
          toast.error(describeError(error, "The review could not be saved.")),
      },
    );
  };

  const columns: Column<ResourceSummary>[] = [
    {
      key: "resource",
      header: "Resource",
      cell: (row) => (
        <div className="min-w-0 space-y-0.5">
          <p className="truncate font-medium">{row.title}</p>
          <p className="truncate text-xs text-muted-foreground">
            {row.subject.name} · {row.topic.title}
            {row.level ? ` · ${row.level.name}` : ""}
          </p>
        </div>
      ),
    },
    {
      key: "tutor",
      header: "Tutor",
      className: "hidden md:table-cell",
      cell: (row) => <span className="text-sm">{row.owner.full_name || row.owner.email}</span>,
    },
    {
      key: "status",
      header: "Status",
      cell: (row) => <ResourceStatusBadge status={row.status} />,
    },
    {
      key: "created",
      header: "Submitted",
      className: "hidden sm:table-cell",
      cell: (row) => (
        <span className="text-sm text-muted-foreground">{formatDate(row.created_at)}</span>
      ),
    },
    {
      key: "actions",
      header: "Actions",
      className: "text-right",
      cell: (row) => (
        <div className="flex flex-wrap justify-end gap-2">
          <ResourcePreview
            resourceId={row.id}
            trigger={
              <Button variant="ghost" size="sm">
                <Eye className="size-4" aria-hidden />
                Preview
              </Button>
            }
          />
          {row.status !== "published" ? (
            <Button
              size="sm"
              disabled={review.isPending}
              onClick={() => handleReview(row.id, "publish")}
            >
              <ShieldCheck className="size-4" aria-hidden />
              Publish
            </Button>
          ) : (
            <Button
              variant="outline"
              size="sm"
              disabled={review.isPending}
              onClick={() => handleReview(row.id, "unpublish")}
            >
              Unpublish
            </Button>
          )}
          <RejectDialog
            resource={row}
            pending={review.isPending}
            onReject={(note) => handleReview(row.id, "reject", note)}
          />
        </div>
      ),
    },
  ];


  const rows = resources.data?.results ?? [];

  return (
    <div className="space-y-4">
      <PageHeader
        eyebrow="Admin"
        title="Resource moderation"
        description="Approve uploads before students can see them, or send them back with a reason."
      />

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
          id="moderation-subject"
          label="Filter by subject"
          value={subjectId}
          options={subjectOptions}
          onValueChange={(value) => {
            setSubjectId(value);
            setPage(1);
          }}
          className="sm:ml-auto"
        />
        <FilterSearch
          id="moderation-search"
          placeholder="Title, topic or subject"
          value={search}
          onChange={(value) => {
            setSearch(value);
            setPage(1);
          }}
        />
      </FilterBar>

      {resources.isPending ? <LoadingBlock rows={5} label="Loading resources" /> : null}

      {resources.isError ? (
        <ErrorBlock
          message="The moderation queue could not be loaded."
          onRetry={() => resources.refetch()}
        />
      ) : null}

      {!resources.isPending && !resources.isError && rows.length === 0 ? (
        <EmptyBlock
          icon={ShieldCheck}
          title="Nothing to review"
          description="No resources match these filters. Uploads appear here as soon as a tutor submits them."
        />
      ) : null}

      {rows.length > 0 && resources.data ? (
        <>
          <DataTable
            caption="Resources awaiting moderation"
            columns={columns}
            rows={rows}
            getRowKey={(row) => row.id}
          />
          <PaginationControls
            page={resources.data.page}
            numPages={resources.data.num_pages}
            count={resources.data.count}
            disabled={resources.isFetching}
            onPageChange={setPage}
          />
        </>
      ) : null}
    </div>
  );
}

