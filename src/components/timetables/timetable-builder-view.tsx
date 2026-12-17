"use client";

import {
  Archive,
  ArrowLeft,
  CalendarDays,
  CalendarPlus,
  CheckCircle2,
  CopyPlus,
  Send,
  Trash2,
  TriangleAlert,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import * as React from "react";
import { toast } from "sonner";

import { ConfirmDialog } from "@/components/console/confirm-dialog";
import { PageHeader } from "@/components/console/page-header";
import { EmptyBlock, ErrorBlock, LoadingBlock } from "@/components/console/query-state";
import { ChangeDialog } from "@/components/timetables/change-dialog";
import { EntryDialog } from "@/components/timetables/entry-dialog";
import { TimetableDetailsDialog } from "@/components/timetables/timetable-dialogs";
import { TimetableStatusBadge } from "@/components/timetables/timetable-status-badge";
import { WeeklyGrid } from "@/components/timetables/weekly-grid";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { describeError } from "@/lib/api/client";
import type { TimetableChangeKind, TimetableGridEntry } from "@/lib/api/types";
import { formatDate } from "@/lib/format";
import {
  useArchiveTimetable,
  useCloneTimetable,
  useDeleteChange,
  useDeleteTimetable,
  usePublishTimetable,
  useTimetable,
  useTimetableChanges,
  useTimetablePreview,
  useTimetableValidation,
} from "@/lib/query/timetables";

const CHANGE_KIND_LABEL: Record<TimetableChangeKind, string> = {
  cancelled: "Cancelled",
  substituted: "Cover teacher",
  room_changed: "Room moved",
};

/** One timetable: the weekly grid, the builder controls and its live changes. */
export function TimetableBuilderView({ timetableId }: { timetableId: string }) {
  const router = useRouter();
  const detail = useTimetable(timetableId);
  const preview = useTimetablePreview(timetableId);
  const changes = useTimetableChanges(timetableId, { page_size: 6 });
  const publish = usePublishTimetable();
  const archive = useArchiveTimetable();
  const clone = useCloneTimetable();
  const remove = useDeleteTimetable();

  const [entryOpen, setEntryOpen] = React.useState(false);
  const [selected, setSelected] = React.useState<TimetableGridEntry | null>(null);
  const [checkRequested, setCheckRequested] = React.useState(false);
  const validation = useTimetableValidation(timetableId, checkRequested);

  const timetable = detail.data;
  const editable = timetable?.status === "draft";

  function openEntry(entry: TimetableGridEntry | null) {
    if (!editable) {
      toast.info("Published timetables are read-only. Create a new draft to change lessons.");
      return;
    }
    setSelected(entry);
    setEntryOpen(true);
  }

  async function handlePublish() {
    try {
      await publish.mutateAsync(timetableId);
      toast.success("Timetable published.");
    } catch (error) {
      toast.error(describeError(error, "The timetable could not be published."));
    }
  }

  async function handleArchive() {
    try {
      await archive.mutateAsync(timetableId);
      toast.success("Timetable archived.");
    } catch (error) {
      toast.error(describeError(error, "The timetable could not be archived."));
    }
  }

  async function handleClone() {
    try {
      const draft = await clone.mutateAsync(timetableId);
      toast.success("A new draft was created from this version.");
      router.push(`/admin/timetables/${draft.id}`);
    } catch (error) {
      toast.error(describeError(error, "The draft could not be created."));
    }
  }

  async function handleDelete() {
    try {
      await remove.mutateAsync(timetableId);
      toast.success("Timetable deleted.");
      router.push("/admin/timetables");
    } catch (error) {
      toast.error(describeError(error, "The timetable could not be deleted."));
    }
  }

  if (detail.isPending) {
    return (
      <div className="space-y-4">
        <PageHeader eyebrow="Admin" title="Timetable" />
        <LoadingBlock rows={5} label="Loading the timetable" />
      </div>
    );
  }

  if (detail.isError || !timetable) {
    return (
      <div className="space-y-4">
        <PageHeader eyebrow="Admin" title="Timetable" />
        <ErrorBlock message="We could not load this timetable." onRetry={() => detail.refetch()} />
        <Button asChild variant="ghost">
          <Link href="/admin/timetables">
            <ArrowLeft className="size-4" aria-hidden />
            Back to timetables
          </Link>
        </Button>
      </div>
    );
  }

  const conflicts = preview.data?.conflicts ?? {};
  const conflictCount = Object.keys(conflicts).length;
  const publishReason =
    timetable.entries_count === 0
      ? "Add at least one lesson before publishing."
      : conflictCount > 0
        ? "Resolve the clashes below before publishing."
        : undefined;
  const changeItems = changes.data?.results ?? [];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Admin"
        title={timetable.display_name}
        description={`${timetable.term.name} · ${formatDate(timetable.term.start_date)} – ${formatDate(timetable.term.end_date)} — version ${timetable.version}.`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button asChild variant="ghost">
              <Link href="/admin/timetables">
                <ArrowLeft className="size-4" aria-hidden />
                Timetables
              </Link>
            </Button>
            <TimetableDetailsDialog timetable={timetable} />
            <ChangeDialog
              timetableId={timetable.id}
              status={timetable.status}
              entries={timetable.entries}
            />
            <Button variant="outline" onClick={() => openEntry(null)} disabled={!editable}>
              <CalendarPlus className="size-4" aria-hidden />
              Add lesson
            </Button>
            {timetable.status === "draft" ? (
              <span
                title={publishReason}
                className={publishReason ? "inline-flex cursor-not-allowed" : "inline-flex"}
              >
                <Button
                  onClick={handlePublish}
                  disabled={publish.isPending || Boolean(publishReason)}
                  aria-disabled={Boolean(publishReason) || undefined}
                  className={publishReason ? "pointer-events-none" : undefined}
                >
                  <Send className="size-4" aria-hidden />
                  {publish.isPending ? "Publishing…" : "Publish"}
                </Button>
              </span>
            ) : null}
            {timetable.status === "published" ? (
              <Button variant="outline" onClick={handleArchive} disabled={archive.isPending}>
                <Archive className="size-4" aria-hidden />
                {archive.isPending ? "Archiving…" : "Archive"}
              </Button>
            ) : null}
            {timetable.status !== "draft" ? (
              <Button variant="outline" onClick={handleClone} disabled={clone.isPending}>
                <CopyPlus className="size-4" aria-hidden />
                {clone.isPending ? "Copying…" : "New draft"}
              </Button>
            ) : null}
            <ConfirmDialog
              trigger={
                <Button variant="ghost" size="icon" aria-label="Delete timetable">
                  <Trash2 className="size-4" aria-hidden />
                </Button>
              }
              title="Delete this timetable?"
              description="The version and every lesson on it are removed. Published versions disappear for students and tutors immediately."
              confirmLabel="Delete timetable"
              destructive
              pending={remove.isPending}
              onConfirm={handleDelete}
            />
          </div>
        }
      />

      <div className="flex flex-wrap items-center gap-3">
        <TimetableStatusBadge status={timetable.status} />
        <p className="text-sm text-muted-foreground">
          {timetable.entries_count} lesson{timetable.entries_count === 1 ? "" : "s"} ·{" "}
          {timetable.changes_count} change{timetable.changes_count === 1 ? "" : "s"} · updated{" "}
          {formatDate(timetable.updated_at)}
        </p>
        {editable ? (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              if (checkRequested) {
                void validation.refetch();
              } else {
                setCheckRequested(true);
              }
            }}
            disabled={validation.isFetching}
          >
            <CheckCircle2 className="size-4" aria-hidden />
            {validation.isFetching ? "Checking…" : "Check for clashes"}
          </Button>
        ) : null}
      </div>

      {!editable ? (
        <Alert>
          <TriangleAlert className="size-4" aria-hidden />
          <AlertTitle>
            {timetable.status === "published" ? "This version is published" : "This version is archived"}
          </AlertTitle>
          <AlertDescription>
            Lessons can only be changed in a draft. Use “New draft” to copy this version, edit it and
            publish it again.
          </AlertDescription>
        </Alert>
      ) : null}

      {conflictCount > 0 ? (
        <Alert variant="destructive">
          <TriangleAlert className="size-4" aria-hidden />
          <AlertTitle>
            {conflictCount} lesson{conflictCount === 1 ? " has a clash" : "s have a clash"}
          </AlertTitle>
          <AlertDescription>
            <ul className="list-disc space-y-1 pl-4">
              {Object.entries(conflicts).map(([entryId, messages]) => {
                const entry = preview.data?.entries.find((row) => row.id === entryId);
                const label = entry
                  ? `${entry.subject.name} · ${entry.day_label} ${entry.start_time}`
                  : "A lesson";
                return (
                  <li key={entryId}>
                    {label}: {messages.join(" ")}
                  </li>
                );
              })}
            </ul>
          </AlertDescription>
        </Alert>
      ) : null}

      {validation.data ? (
        <p className="text-sm text-muted-foreground" role="status">
          {validation.data.valid
            ? "The last check found no clashes."
            : `${Object.keys(validation.data.conflicts).length} clash(es) found — fix the lessons above before publishing.`}
        </p>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle>Weekly grid</CardTitle>
          <CardDescription>
            {editable
              ? "Click a lesson to edit or remove it, or add one from the toolbar."
              : "Read-only view of the lessons on this version."}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {preview.isPending ? <LoadingBlock rows={4} label="Building the grid" /> : null}
          {preview.isError ? (
            <ErrorBlock message="The grid could not be built." onRetry={() => preview.refetch()} />
          ) : null}
          {preview.data ? (
            <WeeklyGrid
              days={preview.data.days}
              slots={preview.data.slots}
              entries={preview.data.entries}
              onEntryClick={editable ? openEntry : undefined}
            />
          ) : null}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Live changes</CardTitle>
          <CardDescription>
            Cancellations, cover teachers and room moves recorded against the published grid.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {changes.isPending ? <LoadingBlock rows={2} label="Loading changes" /> : null}
          {changes.isError ? (
            <ErrorBlock
              message="We could not load the recorded changes."
              onRetry={() => changes.refetch()}
            />
          ) : null}
          {!changes.isPending && !changes.isError && changeItems.length === 0 ? (
            <EmptyBlock
              icon={CalendarDays}
              title="No changes recorded"
              description="When a lesson is cancelled or a room moves, record it here so students see the update."
            />
          ) : null}
          {changeItems.length > 0 ? (
            <ul className="divide-y divide-border">
              {changeItems.map((change) => (
                <li
                  key={change.id}
                  className="flex flex-wrap items-start justify-between gap-3 py-3 first:pt-0 last:pb-0"
                >
                  <div className="min-w-0 space-y-0.5">
                    <p className="text-sm font-medium">
                      {change.entry_subject}
                      <span className="font-normal text-muted-foreground">
                        {" "}
                        · {change.entry_level}
                      </span>
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {formatDate(change.date)} · {CHANGE_KIND_LABEL[change.kind]}
                      {change.substitute_teacher
                        ? ` · ${change.substitute_teacher.full_name || change.substitute_teacher.email}`
                        : ""}
                      {change.replacement_classroom ? ` · ${change.replacement_classroom.name}` : ""}
                    </p>
                    {change.note ? <p className="text-sm">{change.note}</p> : null}
                  </div>
                  <DeleteChangeButton timetableId={timetableId} changeId={change.id} />
                </li>
              ))}
            </ul>
          ) : null}
        </CardContent>
      </Card>

      <EntryDialog
        timetableId={timetable.id}
        open={entryOpen}
        onOpenChange={(open) => {
          setEntryOpen(open);
          if (!open) setSelected(null);
        }}
        entry={selected}
        editable={editable}
      />
    </div>
  );
}

/** Reverses one recorded change; the entry itself stays on the grid. */
function DeleteChangeButton({ timetableId, changeId }: { timetableId: string; changeId: string }) {
  const remove = useDeleteChange();

  async function handleConfirm() {
    try {
      await remove.mutateAsync({ timetableId, changeId });
      toast.success("Change removed.");
    } catch (error) {
      toast.error(describeError(error, "The change could not be removed."));
    }
  }

  return (
    <ConfirmDialog
      trigger={
        <Button variant="ghost" size="icon" aria-label="Remove this change">
          <Trash2 className="size-4" aria-hidden />
        </Button>
      }
      title="Remove this change?"
      description="The lesson returns to its normal teacher, room and status on that date."
      confirmLabel="Remove change"
      destructive
      pending={remove.isPending}
      onConfirm={handleConfirm}
    />
  );
}
