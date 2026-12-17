"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { CalendarClock } from "lucide-react";
import * as React from "react";
import { useForm, useWatch, type Path, type UseFormReturn } from "react-hook-form";
import { toast } from "sonner";

import { FormError } from "@/components/forms/form-error";
import { FormField } from "@/components/forms/form-field";
import { SelectField } from "@/components/forms/select-field";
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
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { describeError, toFieldErrors } from "@/lib/api/client";
import type { TimetableChangeInput, TimetableEntry, TimetableStatus } from "@/lib/api/types";
import { useCreateChange, useTimetableOptions } from "@/lib/query/timetables";
import {
  timetableChangeSchema,
  type TimetableChangeValues,
} from "@/lib/validation/timetables";

const FIELD_KEYS = [
  "entry",
  "date",
  "kind",
  "substitute_teacher",
  "replacement_classroom",
  "note",
] as const satisfies readonly Path<TimetableChangeValues>[];

function applyServerErrors(
  form: UseFormReturn<TimetableChangeValues>,
  error: unknown,
  fallback: string,
) {
  const fields = toFieldErrors(error);
  FIELD_KEYS.forEach((key) => {
    const message = fields[key];
    if (message) form.setError(key, { type: "server", message });
  });
  if (Object.keys(fields).length === 0) {
    form.setError("root", { message: describeError(error, fallback) });
  }
}

type ChangeDialogProps = {
  timetableId: string;
  status: TimetableStatus;
  entries: TimetableEntry[];
};

/**
 * Records a one-date cancellation, cover teacher or room move.
 *
 * The API only allows temporary changes on a published timetable, so the
 * trigger is disabled everywhere else rather than failing on submit.
 */
export function ChangeDialog({ timetableId, status, entries }: ChangeDialogProps) {
  const [open, setOpen] = React.useState(false);
  const options = useTimetableOptions();
  const create = useCreateChange();
  const form = useForm<TimetableChangeValues>({
    resolver: zodResolver(timetableChangeSchema),
    defaultValues: {
      entry: "",
      date: "",
      kind: "cancelled",
      substitute_teacher: "",
      replacement_classroom: "",
      note: "",
    },
  });

  const kind = useWatch({ control: form.control, name: "kind" });
  const entryId = useWatch({ control: form.control, name: "entry" });
  const substituteValue = useWatch({ control: form.control, name: "substitute_teacher" });
  const classroomValue = useWatch({ control: form.control, name: "replacement_classroom" });
  const selectedEntry = entries.find((entry) => entry.id === entryId);
  const published = status === "published";

  function handleOpenChange(next: boolean) {
    if (next) form.reset();
    setOpen(next);
  }

  const onSubmit = form.handleSubmit(async (values) => {
    const payload: TimetableChangeInput = {
      entry: values.entry,
      date: values.date,
      kind: values.kind,
      substitute_teacher: values.substitute_teacher === "" ? null : values.substitute_teacher,
      replacement_classroom:
        values.replacement_classroom === "" ? null : values.replacement_classroom,
      note: values.note,
    };
    try {
      await create.mutateAsync({ timetableId, data: payload });
      toast.success("Temporary change recorded.");
      form.reset();
      setOpen(false);
    } catch (error) {
      applyServerErrors(form, error, "The change could not be recorded.");
    }
  });

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" disabled={!published || entries.length === 0}>
          <CalendarClock className="size-4" aria-hidden />
          Temporary change
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Record a temporary change</DialogTitle>
          <DialogDescription>
            Changes apply to one date only and never touch the weekly grid. Students and the
            affected tutors see them immediately.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={onSubmit} className="space-y-4" noValidate>
          <FormError message={form.formState.errors.root?.message} title="Could not save" />

          <SelectField
            id="change-entry"
            label="Lesson"
            value={entryId}
            onValueChange={(value) => form.setValue("entry", value, { shouldValidate: true })}
            options={entries.map((entry) => ({
              value: entry.id,
              label: `${entry.level.name} · ${entry.subject.name} — ${entry.day_label} ${entry.start_time}`,
            }))}
            placeholder="Choose a lesson"
            error={form.formState.errors.entry?.message}
          />

          <FormField
            id="change-date"
            label="Date"
            type="date"
            description={
              selectedEntry
                ? `${selectedEntry.subject.name} runs on ${selectedEntry.day_label}s only.`
                : "Pick a date inside the term that falls on the lesson's weekday."
            }
            error={form.formState.errors.date?.message}
            {...form.register("date")}
          />

          <SelectField
            id="change-kind"
            label="What changes?"
            value={kind}
            onValueChange={(value) =>
              form.setValue("kind", value as TimetableChangeValues["kind"], {
                shouldValidate: true,
              })
            }
            options={(options.data?.change_kinds ?? []).map((item) => ({
              value: item.value,
              label: item.label,
            }))}
            error={form.formState.errors.kind?.message}
          />

          {kind === "substituted" ? (
            <SelectField
              id="change-substitute"
              label="Cover teacher"
              value={substituteValue}
              onValueChange={(value) =>
                form.setValue("substitute_teacher", value, { shouldValidate: true })
              }
              options={(options.data?.teachers ?? []).map((teacher) => ({
                value: teacher.id,
                label: teacher.full_name,
              }))}
              placeholder="Choose a teacher"
              error={form.formState.errors.substitute_teacher?.message}
            />
          ) : null}

          {kind === "room_changed" ? (
            <SelectField
              id="change-room"
              label="Replacement classroom"
              value={classroomValue}
              onValueChange={(value) =>
                form.setValue("replacement_classroom", value, { shouldValidate: true })
              }
              options={(options.data?.classrooms ?? []).map((room) => ({
                value: room.id,
                label: room.building ? `${room.name} · ${room.building}` : room.name,
              }))}
              placeholder="Choose a classroom"
              error={form.formState.errors.replacement_classroom?.message}
            />
          ) : null}

          <div className="space-y-1">
            <Label htmlFor="change-note">Note (optional)</Label>
            <Textarea id="change-note" rows={2} maxLength={300} {...form.register("note")} />
            {form.formState.errors.note ? (
              <p className="text-sm text-destructive">{form.formState.errors.note.message}</p>
            ) : null}
          </div>

          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <SubmitButton pending={create.isPending}>Record change</SubmitButton>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

