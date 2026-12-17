"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Trash2 } from "lucide-react";
import * as React from "react";
import { useForm, useWatch, type Path, type UseFormReturn } from "react-hook-form";
import { toast } from "sonner";

import { ConfirmDialog } from "@/components/console/confirm-dialog";
import { FormError } from "@/components/forms/form-error";
import { SelectField } from "@/components/forms/select-field";
import { SubmitButton } from "@/components/forms/submit-button";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { describeError, toFieldErrors } from "@/lib/api/client";
import type { TimetableEntryInput, TimetableGridEntry, Weekday } from "@/lib/api/types";
import {
  useCreateEntry,
  useDeleteEntry,
  useTimetableOptions,
  useUpdateEntry,
} from "@/lib/query/timetables";
import { timetableEntrySchema, type TimetableEntryValues } from "@/lib/validation/timetables";

const FIELD_KEYS = [
  "level",
  "subject",
  "teacher",
  "classroom",
  "day_of_week",
  "time_slot",
  "lesson_type",
  "notes",
] as const satisfies readonly Path<TimetableEntryValues>[];

/** Empty strings become "not set" so the API clears the optional fields. */
function optional(value: string): string | null {
  return value === "" ? null : value;
}

function defaultsFor(entry?: TimetableGridEntry | null): TimetableEntryValues {
  return {
    level: entry?.level.id ?? "",
    subject: entry?.subject.id ?? "",
    teacher: entry?.teacher.id ?? "",
    classroom: entry?.classroom?.id ?? "",
    day_of_week: String(entry?.day_of_week ?? 0) as TimetableEntryValues["day_of_week"],
    time_slot: entry?.time_slot?.id ?? "",
    lesson_type: entry?.lesson_type ?? "regular",
    notes: entry?.notes ?? "",
  };
}

function toPayload(values: TimetableEntryValues): TimetableEntryInput {
  return {
    level: values.level,
    subject: values.subject,
    teacher: values.teacher,
    classroom: optional(values.classroom),
    day_of_week: Number(values.day_of_week) as Weekday,
    time_slot: values.time_slot,
    lesson_type: values.lesson_type,
    notes: values.notes,
  };
}

function applyServerErrors(
  form: UseFormReturn<TimetableEntryValues>,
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


type EntryDialogProps = {
  timetableId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Present when editing; omitted when adding a lesson. */
  entry?: TimetableGridEntry | null;
  /** Drafts can change; a published version must be edited through a new draft. */
  editable?: boolean;
};

/** Adds a lesson to the grid or edits the one the administrator clicked. */
export function EntryDialog({
  timetableId,
  open,
  onOpenChange,
  entry = null,
  editable = true,
}: EntryDialogProps) {
  const options = useTimetableOptions();
  const create = useCreateEntry();
  const update = useUpdateEntry();
  const remove = useDeleteEntry();
  const editing = Boolean(entry);
  const form = useForm<TimetableEntryValues>({
    resolver: zodResolver(timetableEntrySchema),
    defaultValues: defaultsFor(entry),
  });

  React.useEffect(() => {
    if (open) form.reset(defaultsFor(entry));
  }, [open, entry, form]);

  const onSubmit = form.handleSubmit(async (values) => {
    try {
      if (entry) {
        await update.mutateAsync({
          timetableId,
          entryId: entry.id,
          data: toPayload(values),
        });
        toast.success("Lesson updated.");
      } else {
        await create.mutateAsync({ timetableId, data: toPayload(values) });
        toast.success("Lesson added to the grid.");
      }
      onOpenChange(false);
    } catch (error) {
      applyServerErrors(form, error, "The lesson could not be saved.");
    }
  });

  const lessonSlots = (options.data?.time_slots ?? []).filter((slot) => slot.kind === "lesson");
  const levels = options.data?.levels ?? [];
  const subjects = options.data?.subjects ?? [];
  const teachers = options.data?.teachers ?? [];
  const classrooms = options.data?.classrooms ?? [];

  const levelValue = useWatch({ control: form.control, name: "level" });
  const subjectValue = useWatch({ control: form.control, name: "subject" });
  const teacherValue = useWatch({ control: form.control, name: "teacher" });
  const classroomValue = useWatch({ control: form.control, name: "classroom" });
  const dayValue = useWatch({ control: form.control, name: "day_of_week" });
  const slotValue = useWatch({ control: form.control, name: "time_slot" });
  const lessonTypeValue = useWatch({ control: form.control, name: "lesson_type" });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{editing ? "Edit lesson" : "Add a lesson"}</DialogTitle>
          <DialogDescription>
            {editable
              ? "The grid rejects a lesson when the class, the tutor or the room is already booked in that period."
              : "This timetable is not a draft, so lessons are read-only. Create a new draft to plan changes."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={onSubmit} className="space-y-4" noValidate>
          <FormError message={form.formState.errors.root?.message} title="Could not save" />

          <div className="grid gap-4 sm:grid-cols-2">
            <SelectField
              id="entry-level"
              label="Class"
              value={levelValue}
              onValueChange={(value) => form.setValue("level", value, { shouldValidate: true })}
              options={levels.map((level) => ({ value: level.id, label: level.name }))}
              placeholder="Choose a class"
              error={form.formState.errors.level?.message}
              disabled={!editable}
            />
            <SelectField
              id="entry-subject"
              label="Subject"
              value={subjectValue}
              onValueChange={(value) => form.setValue("subject", value, { shouldValidate: true })}
              options={subjects.map((subject) => ({
                value: subject.id,
                label: `${subject.name} (${subject.code})`,
              }))}
              placeholder="Choose a subject"
              error={form.formState.errors.subject?.message}
              disabled={!editable}
            />
            <SelectField
              id="entry-teacher"
              label="Tutor"
              value={teacherValue}
              onValueChange={(value) => form.setValue("teacher", value, { shouldValidate: true })}
              options={teachers.map((teacher) => ({
                value: teacher.id,
                label: teacher.full_name,
              }))}
              placeholder="Choose a tutor"
              description="Only tutors assigned to this class and subject can take it."
              error={form.formState.errors.teacher?.message}
              disabled={!editable}
            />
            <SelectField
              id="entry-classroom"
              label="Classroom"
              value={classroomValue}
              onValueChange={(value) => form.setValue("classroom", value)}
              options={[
                { value: "", label: "No fixed room" },
                ...classrooms.map((room) => ({
                  value: room.id,
                  label: room.building ? `${room.name} · ${room.building}` : room.name,
                })),
              ]}
              disabled={!editable}
            />
            <SelectField
              id="entry-day"
              label="Day"
              value={dayValue}
              onValueChange={(value) =>
                form.setValue("day_of_week", value as TimetableEntryValues["day_of_week"], {
                  shouldValidate: true,
                })
              }
              options={(options.data?.weekdays ?? []).map((day) => ({
                value: String(day.value),
                label: day.label,
              }))}
              error={form.formState.errors.day_of_week?.message}
              disabled={!editable}
            />
            <SelectField
              id="entry-slot"
              label="Period"
              value={slotValue}
              onValueChange={(value) => form.setValue("time_slot", value, { shouldValidate: true })}
              options={lessonSlots.map((slot) => ({
                value: slot.id,
                label: `${slot.label} (${slot.start_time}–${slot.end_time})`,
              }))}
              placeholder="Choose a lesson period"
              description="Breaks and lunch are not lesson periods."
              error={form.formState.errors.time_slot?.message}
              disabled={!editable}
            />
            <SelectField
              id="entry-type"
              label="Lesson type"
              value={lessonTypeValue}
              onValueChange={(value) =>
                form.setValue("lesson_type", value as TimetableEntryValues["lesson_type"])
              }
              options={(options.data?.lesson_types ?? []).map((type) => ({
                value: type.value,
                label: type.label,
              }))}
              disabled={!editable}
            />
          </div>


          <div className="space-y-1">
            <Label htmlFor="entry-notes">Note (optional)</Label>
            <Textarea
              id="entry-notes"
              rows={2}
              maxLength={300}
              disabled={!editable}
              {...form.register("notes")}
            />
            {form.formState.errors.notes ? (
              <p className="text-sm text-destructive">{form.formState.errors.notes.message}</p>
            ) : null}
          </div>

          <DialogFooter className="gap-2 sm:justify-between">
            {entry ? (
              <ConfirmDialog
                trigger={
                  <Button type="button" variant="ghost" size="sm" className="text-destructive">
                    <Trash2 className="size-4" aria-hidden />
                    Remove lesson
                  </Button>
                }
                title="Remove this lesson?"
                description={`${entry.subject.name} for ${entry.level.name} will be removed from every ${entry.day_label} in this version.`}
                confirmLabel="Remove lesson"
                destructive
                pending={remove.isPending}
                onConfirm={async () => {
                  try {
                    await remove.mutateAsync({ timetableId, entryId: entry.id });
                    toast.success("Lesson removed.");
                    onOpenChange(false);
                  } catch (error) {
                    toast.error(describeError(error, "The lesson could not be removed."));
                  }
                }}
              />
            ) : (
              <span />
            )}
            <div className="flex gap-2">
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <SubmitButton pending={create.isPending || update.isPending} disabled={!editable}>
                {editing ? "Save lesson" : "Add lesson"}
              </SubmitButton>
            </div>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

