"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { GraduationCap, Plus, ShieldCheck, X } from "lucide-react";
import * as React from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { ConfirmDialog } from "@/components/console/confirm-dialog";
import { DataTable, type Column } from "@/components/console/data-table";
import { FilterBar } from "@/components/console/filter-bar";
import { FilterChips } from "@/components/console/filter-controls";
import { PageHeader } from "@/components/console/page-header";
import { EmptyBlock, ErrorBlock, LoadingBlock } from "@/components/console/query-state";
import { TutorStatusBadge } from "@/components/console/status-badge";
import { FormError } from "@/components/forms/form-error";
import { SelectField } from "@/components/forms/select-field";
import { SubmitButton } from "@/components/forms/submit-button";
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
import { Textarea } from "@/components/ui/textarea";
import { describeError } from "@/lib/api/client";
import type { TutorSummary } from "@/lib/api/types";
import { formatDate } from "@/lib/format";
import {
  useAssignments,
  useAssignTutor,
  useRemoveAssignment,
  useSubjects,
} from "@/lib/query/academics";
import { useReviewTutor, useTutorDirectory } from "@/lib/query/reports";
import { reviewNoteSchema, type ReviewNoteValues } from "@/lib/validation/console";

const STATUS_OPTIONS = [
  { value: "all", label: "All" },
  { value: "pending", label: "Pending" },
  { value: "approved", label: "Approved" },
  { value: "rejected", label: "Rejected" },
];

function RejectTutorDialog({ tutor }: { tutor: TutorSummary }) {
  const [open, setOpen] = React.useState(false);
  const review = useReviewTutor();
  const form = useForm<ReviewNoteValues>({
    resolver: zodResolver(reviewNoteSchema),
    defaultValues: { note: "" },
  });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          <X className="size-4" aria-hidden />
          Reject
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Reject {tutor.full_name || tutor.email}</DialogTitle>
          <DialogDescription>
            The tutor sees this note in their console, so explain what is missing.
          </DialogDescription>
        </DialogHeader>
        <form
          className="space-y-4"
          noValidate
          onSubmit={form.handleSubmit((values) => {
            review.mutate(
              { tutorId: tutor.id, decision: "rejected", note: values.note },
              {
                onSuccess: () => {
                  toast.success("Application rejected.");
                  setOpen(false);
                  form.reset();
                },
                onError: (error) =>
                  toast.error(describeError(error, "The decision could not be saved.")),
              },
            );
          })}
        >
          <FormError message={form.formState.errors.root?.message} title="Could not save" />
          <div className="space-y-1">
            <label htmlFor={`tutor-note-${tutor.id}`} className="text-sm font-medium">
              Reason
            </label>
            <Textarea
              id={`tutor-note-${tutor.id}`}
              rows={3}
              aria-invalid={Boolean(form.formState.errors.note)}
              {...form.register("note")}
            />
            {form.formState.errors.note ? (
              <p className="text-sm text-destructive">{form.formState.errors.note.message}</p>
            ) : null}
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <SubmitButton pending={review.isPending} variant="destructive">
              Reject application
            </SubmitButton>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function AssignSubjectsDialog({ tutor }: { tutor: TutorSummary }) {
  const [open, setOpen] = React.useState(false);
  const [subjectId, setSubjectId] = React.useState("");
  const subjects = useSubjects({ page_size: 100, is_active: true });
  const assignments = useAssignments({ tutor: tutor.id });
  const assign = useAssignTutor();
  const remove = useRemoveAssignment();

  const options = (subjects.data?.results ?? []).map((subject) => ({
    value: subject.id,
    label: `${subject.name} (${subject.code})`,
  }));

  const rows = assignments.data ?? [];

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" disabled={tutor.approval_status !== "approved"}>
          <Plus className="size-4" aria-hidden />
          Subjects
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Subjects for {tutor.full_name || tutor.email}</DialogTitle>
          <DialogDescription>
            Only approved tutors with a subject assignment can upload resources.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
            <SelectField
              id={`assign-${tutor.id}`}
              label="Subject"
              value={subjectId}
              options={options}
              placeholder="Choose a subject"
              onValueChange={setSubjectId}
            />
            <Button
              type="button"
              disabled={!subjectId || assign.isPending}
              onClick={() =>
                assign.mutate(
                  { tutor: tutor.id, subject: subjectId },
                  {
                    onSuccess: () => {
                      toast.success("Subject assigned.");
                      setSubjectId("");
                    },
                    onError: (error) =>
                      toast.error(describeError(error, "The subject could not be assigned.")),
                  },
                )
              }
            >
              Assign
            </Button>
          </div>

          {assignments.isPending ? <LoadingBlock rows={2} label="Loading assignments" /> : null}

          {rows.length === 0 && !assignments.isPending ? (
            <p className="text-sm text-muted-foreground">No subjects assigned yet.</p>
          ) : (
            <ul className="divide-y divide-border rounded-lg border border-border">
              {rows.map((assignment) => (
                <li
                  key={assignment.id}
                  className="flex items-center justify-between gap-2 px-3 py-2 text-sm"
                >
                  <span>{assignment.subject.name}</span>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`Remove ${assignment.subject.name}`}
                    disabled={remove.isPending}
                    onClick={() =>
                      remove.mutate(assignment.id, {
                        onSuccess: () => toast.success("Assignment removed."),
                        onError: (error) =>
                          toast.error(describeError(error, "Could not remove the assignment.")),
                      })
                    }
                  >
                    <X className="size-4" aria-hidden />
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}


export function TutorsView({ initialStatus = "" }: { initialStatus?: string }) {
  const [status, setStatus] = React.useState(initialStatus || "all");
  const tutors = useTutorDirectory(status === "all" ? {} : { status });
  const review = useReviewTutor();

  const approve = (tutor: TutorSummary) => {
    review.mutate(
      { tutorId: tutor.id, decision: "approved" },
      {
        onSuccess: () => toast.success(`${tutor.full_name || tutor.email} is now an approved tutor.`),
        onError: (error) =>
          toast.error(describeError(error, "The application could not be approved.")),
      },
    );
  };

  const columns: Column<TutorSummary>[] = [
    {
      key: "tutor",
      header: "Tutor",
      cell: (row) => (
        <div className="min-w-0 space-y-0.5">
          <p className="truncate font-medium">{row.full_name || row.email}</p>
          <p className="truncate text-xs text-muted-foreground">{row.email}</p>
          {row.qualification ? (
            <p className="truncate text-xs text-muted-foreground">{row.qualification}</p>
          ) : null}
        </div>
      ),
    },
    {
      key: "status",
      header: "Approval",
      cell: (row) => <TutorStatusBadge status={row.approval_status} />,
    },
    {
      key: "subjects",
      header: "Subjects",
      className: "hidden md:table-cell",
      cell: (row) =>
        row.subjects.length === 0 ? (
          <span className="text-xs text-muted-foreground">None</span>
        ) : (
          <span className="flex flex-wrap gap-1">
            {row.subjects.map((subject) => (
              <Badge key={subject.id} variant="secondary">
                {subject.name}
              </Badge>
            ))}
          </span>
        ),
    },
    {
      key: "output",
      header: "Output",
      className: "hidden sm:table-cell",
      cell: (row) => (
        <span className="text-sm text-muted-foreground">
          {row.published}/{row.resources} published · {row.downloads} downloads
        </span>
      ),
    },
    {
      key: "joined",
      header: "Joined",
      className: "hidden lg:table-cell",
      cell: (row) => (
        <span className="text-sm text-muted-foreground">{formatDate(row.joined_at)}</span>
      ),
    },
    {
      key: "actions",
      header: "Actions",
      className: "text-right",
      cell: (row) => (
        <div className="flex flex-wrap justify-end gap-2">
          <AssignSubjectsDialog tutor={row} />
          {row.approval_status !== "approved" ? (
            <ConfirmDialog
              trigger={
                <Button size="sm" disabled={review.isPending}>
                  <ShieldCheck className="size-4" aria-hidden />
                  Approve
                </Button>
              }
              title={`Approve ${row.full_name || row.email}?`}
              description="Approved tutors can upload resources for the subjects you assign."
              confirmLabel="Approve tutor"
              pending={review.isPending}
              onConfirm={() => approve(row)}
            />
          ) : null}
          {row.approval_status !== "rejected" ? <RejectTutorDialog tutor={row} /> : null}
        </div>
      ),
    },
  ];

  const rows = tutors.data ?? [];

  return (
    <div className="space-y-4">
      <PageHeader
        eyebrow="Admin"
        title="Tutors"
        description="Verify qualifications, approve accounts and control which subjects they upload for."
      />

      <FilterBar>
        <FilterChips
          label="Filter by approval status"
          value={status}
          options={STATUS_OPTIONS}
          onChange={setStatus}
        />
      </FilterBar>

      {tutors.isPending ? <LoadingBlock rows={5} label="Loading tutors" /> : null}

      {tutors.isError ? (
        <ErrorBlock message="Tutors could not be loaded." onRetry={() => tutors.refetch()} />
      ) : null}

      {!tutors.isPending && !tutors.isError && rows.length === 0 ? (
        <EmptyBlock
          icon={GraduationCap}
          title="No tutors in this view"
          description="Create tutor accounts from the Users page, then approve them here."
        />
      ) : null}

      {rows.length > 0 ? (
        <DataTable
          caption="Tutor roster with approval state"
          columns={columns}
          rows={rows}
          getRowKey={(row) => row.id}
        />
      ) : null}
    </div>
  );
}

