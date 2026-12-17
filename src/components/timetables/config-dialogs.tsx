"use client";

/** Dialogs for the configuration tables behind the weekly grid. */
import { zodResolver } from "@hookform/resolvers/zod";
import { Pencil, Plus, Trash2 } from "lucide-react";
import * as React from "react";
import { useForm, type FieldValues, type Path, type UseFormReturn } from "react-hook-form";
import { toast } from "sonner";

import { ConfirmDialog } from "@/components/console/confirm-dialog";
import { FormError } from "@/components/forms/form-error";
import { FormField } from "@/components/forms/form-field";
import { SelectField } from "@/components/forms/select-field";
import { SubmitButton } from "@/components/forms/submit-button";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { describeError, toFieldErrors } from "@/lib/api/client";
import type {
  Classroom,
  TeachingAssignment,
  Term,
  TimeSlot,
  TimetableClassSubject,
} from "@/lib/api/types";
import {
  useCreateClassroom,
  useCreateClassSubject,
  useCreateTeachingAssignment,
  useCreateTerm,
  useCreateTimeSlot,
  useUpdateClassroom,
  useUpdateClassSubject,
  useUpdateTeachingAssignment,
  useUpdateTerm,
  useUpdateTimeSlot,
  type ClassSubjectUpdateInput,
  type TeachingAssignmentUpdateInput,
  type TermUpdateInput,
} from "@/lib/query/timetables";
import {
  classroomSchema,
  classSubjectSchema,
  teachingAssignmentSchema,
  termSchema,
  timeSlotSchema,
  type ClassroomValues,
  type ClassSubjectValues,
  type TeachingAssignmentValues,
  type TermValues,
  type TimeSlotValues,
} from "@/lib/validation/timetables";

function applyFieldErrors<T extends FieldValues>(
  form: UseFormReturn<T>,
  error: unknown,
  keys: readonly Path<T>[],
  fallback: string,
) {
  const fields = toFieldErrors(error);
  keys.forEach((key) => {
    const message = fields[String(key)];
    if (message) form.setError(key, { type: "server", message });
  });
  if (Object.keys(fields).length === 0) {
    form.setError("root", { message: describeError(error, fallback) });
  }
}

/**
 * Defaults are recomputed from the latest row every time a dialog opens, so an
 * edit that just succeeded never reappears with the values it replaced.
 */
function termDefaults(term?: Term): TermValues {
  return {
    name: term?.name ?? "",
    start_date: term?.start_date ?? "",
    end_date: term?.end_date ?? "",
    is_current: term?.is_current ?? false,
  };
}

function timeSlotDefaults(slot?: TimeSlot): TimeSlotValues {
  return {
    label: slot?.label ?? "",
    kind: slot?.kind ?? "lesson",
    start_time: slot?.start_time ?? "",
    end_time: slot?.end_time ?? "",
    order: slot?.order ?? 0,
    is_active: slot?.is_active ?? true,
  };
}

function classroomDefaults(classroom?: Classroom): ClassroomValues {
  return {
    name: classroom?.name ?? "",
    capacity: classroom?.capacity ?? null,
    building: classroom?.building ?? "",
    is_active: classroom?.is_active ?? true,
  };
}

function classSubjectDefaults(link?: TimetableClassSubject): ClassSubjectValues {
  return {
    level: link?.level.id ?? "",
    subject: link?.subject.id ?? "",
    weekly_periods: link?.weekly_periods ?? 1,
    is_active: link?.is_active ?? true,
  };
}

function teachingAssignmentDefaults(assignment?: TeachingAssignment): TeachingAssignmentValues {
  return {
    level: assignment?.level.id ?? "",
    subject: assignment?.subject.id ?? "",
    teacher: assignment?.teacher.id ?? "",
    is_active: assignment?.is_active ?? true,
  };
}

type ShellProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  trigger: React.ReactNode;
  title: string;
  description: string;
  pending: boolean;
  submitLabel: string;
  onSubmit: () => void;
  children: React.ReactNode;
};

/** Shared frame so every configuration dialog looks and behaves the same. */
function FormDialogShell({
  open,
  onOpenChange,
  trigger,
  title,
  description,
  pending,
  submitLabel,
  onSubmit,
  children,
}: ShellProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>
        {/* Radix clones its trigger child with onClick/ref, so it must be a DOM
            element here: the add/edit buttons are components that would drop them. */}
        <span className="inline-flex">{trigger}</span>
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        <form onSubmit={onSubmit} className="space-y-4" noValidate>
          {children}
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <SubmitButton pending={pending}>{submitLabel}</SubmitButton>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function AddResourceButton({ label, disabledReason }: { label: string; disabledReason?: string }) {
  const blocked = Boolean(disabledReason);
  return (
    // The wrapper keeps the explanation hoverable: a disabled button swallows pointer events.
    <span
      title={disabledReason}
      className={blocked ? "inline-flex cursor-not-allowed" : "inline-flex"}
    >
      <Button
        size="sm"
        disabled={blocked}
        aria-disabled={blocked || undefined}
        className={blocked ? "pointer-events-none" : undefined}
      >
        <Plus className="size-4" aria-hidden />
        {label}
      </Button>
    </span>
  );
}

export function EditResourceButton({ label }: { label: string }) {
  return (
    <Button variant="ghost" size="sm" aria-label={`Edit ${label}`}>
      <Pencil className="size-4" aria-hidden />
    </Button>
  );
}

/** Delete action for a configuration row; the caller owns the mutation. */
export function DeleteResourceButton({
  label,
  title,
  description,
  pending,
  onConfirm,
}: {
  label: string;
  title: string;
  description: string;
  pending: boolean;
  onConfirm: () => Promise<unknown> | void;
}) {
  return (
    <ConfirmDialog
      trigger={
        <Button variant="ghost" size="sm" aria-label={`Delete ${label}`}>
          <Trash2 className="size-4" aria-hidden />
        </Button>
      }
      title={title}
      description={description}
      confirmLabel="Delete"
      destructive
      pending={pending}
      onConfirm={() => {
        void Promise.resolve(onConfirm()).catch((error: unknown) => {
          toast.error(describeError(error, "The item could not be deleted."));
        });
      }}
    />
  );
}

/* ---------------------------------------------------------------------- terms */

function TermFields({ form }: { form: UseFormReturn<TermValues> }) {
  return (
    <>
      <FormError message={form.formState.errors.root?.message} title="Could not save" />
      <FormField
        id="term-name"
        label="Term name"
        placeholder="Term 1"
        error={form.formState.errors.name?.message}
        {...form.register("name")}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField
          id="term-start"
          label="Starts"
          type="date"
          error={form.formState.errors.start_date?.message}
          {...form.register("start_date")}
        />
        <FormField
          id="term-end"
          label="Ends"
          type="date"
          error={form.formState.errors.end_date?.message}
          {...form.register("end_date")}
        />
      </div>
      <div className="flex items-center gap-2">
        <Checkbox
          id="term-current"
          checked={form.watch("is_current")}
          onCheckedChange={(checked) => form.setValue("is_current", checked === true)}
        />
        <Label htmlFor="term-current">This is the current term</Label>
      </div>
      <p className="text-xs text-muted-foreground">
        Students and tutors see the published timetable of the current term, and one-date changes
        can only fall inside a term.
      </p>
    </>
  );
}

/** Creates a term or edits an existing one. */
export function TermDialog({ term }: { term?: Term }) {
  const [open, setOpen] = React.useState(false);
  const create = useCreateTerm();
  const update = useUpdateTerm();
  const form = useForm<TermValues>({
    resolver: zodResolver(termSchema),
    defaultValues: termDefaults(term),
  });

  function handleOpenChange(next: boolean) {
    if (next) form.reset(termDefaults(term));
    setOpen(next);
  }

  const onSubmit = form.handleSubmit(async (values) => {
    try {
      if (term) {
        const payload: TermUpdateInput = values;
        await update.mutateAsync({ id: term.id, data: payload });
        toast.success("Term updated.");
      } else {
        await create.mutateAsync(values);
        toast.success("Term created.");
      }
      setOpen(false);
    } catch (error) {
      applyFieldErrors(
        form,
        error,
        ["name", "start_date", "end_date", "is_current"],
        "The term could not be saved.",
      );
    }
  });

  return (
    <FormDialogShell
      open={open}
      onOpenChange={handleOpenChange}
      trigger={
        term ? <EditResourceButton label={term.name} /> : <AddResourceButton label="Term" />
      }
      title={term ? `Edit ${term.name}` : "New term"}
      description="Timetables are always built for one term, so terms must exist before a draft can start."
      pending={create.isPending || update.isPending}
      submitLabel={term ? "Save changes" : "Create term"}
      onSubmit={onSubmit}
    >
      <TermFields form={form} />
    </FormDialogShell>
  );
}

/* ----------------------------------------------------------------- time slots */

function TimeSlotFields({ form }: { form: UseFormReturn<TimeSlotValues> }) {
  return (
    <>
      <FormError message={form.formState.errors.root?.message} title="Could not save" />
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField
          id="slot-label"
          label="Period name"
          placeholder="Period 1"
          error={form.formState.errors.label?.message}
          {...form.register("label")}
        />
        <SelectField
          id="slot-kind"
          label="Kind"
          value={form.watch("kind")}
          onValueChange={(value) =>
            form.setValue("kind", value as TimeSlotValues["kind"], { shouldValidate: true })
          }
          options={[
            { value: "lesson", label: "Lesson" },
            { value: "break", label: "Break" },
            { value: "lunch", label: "Lunch" },
          ]}
          description="Only lesson periods can hold a lesson."
          error={form.formState.errors.kind?.message}
        />
        <FormField
          id="slot-start"
          label="Starts"
          type="time"
          error={form.formState.errors.start_time?.message}
          {...form.register("start_time")}
        />
        <FormField
          id="slot-end"
          label="Ends"
          type="time"
          error={form.formState.errors.end_time?.message}
          {...form.register("end_time")}
        />
        <FormField
          id="slot-order"
          label="Order"
          type="number"
          min={0}
          max={999}
          description="Lower numbers appear higher in the grid."
          error={form.formState.errors.order?.message}
          {...form.register("order", { valueAsNumber: true })}
        />
      </div>
      <div className="flex items-center gap-2">
        <Checkbox
          id="slot-active"
          checked={form.watch("is_active")}
          onCheckedChange={(checked) => form.setValue("is_active", checked === true)}
        />
        <Label htmlFor="slot-active">Available for new lessons</Label>
      </div>
      <p className="text-xs text-muted-foreground">
        A period that is no longer used should be made inactive rather than deleted, so history
        stays intact.
      </p>
    </>
  );
}

/** Creates a period on the daily school timetable. */
export function TimeSlotDialog({ slot }: { slot?: TimeSlot }) {
  const [open, setOpen] = React.useState(false);
  const create = useCreateTimeSlot();
  const update = useUpdateTimeSlot();
  const form = useForm<TimeSlotValues>({
    resolver: zodResolver(timeSlotSchema),
    defaultValues: timeSlotDefaults(slot),
  });

  function handleOpenChange(next: boolean) {
    if (next) form.reset(timeSlotDefaults(slot));
    setOpen(next);
  }

  const onSubmit = form.handleSubmit(async (values) => {
    try {
      if (slot) {
        await update.mutateAsync({ id: slot.id, data: values });
        toast.success("Period updated.");
      } else {
        await create.mutateAsync(values);
        toast.success("Period created.");
      }
      setOpen(false);
    } catch (error) {
      applyFieldErrors(
        form,
        error,
        ["label", "kind", "start_time", "end_time", "order", "is_active"],
        "The period could not be saved.",
      );
    }
  });

  return (
    <FormDialogShell
      open={open}
      onOpenChange={handleOpenChange}
      trigger={
        slot ? <EditResourceButton label={slot.label} /> : <AddResourceButton label="Period" />
      }
      title={slot ? `Edit ${slot.label}` : "New period"}
      description="Periods are shared by every class, so they line up across the whole school."
      pending={create.isPending || update.isPending}
      submitLabel={slot ? "Save changes" : "Create period"}
      onSubmit={onSubmit}
    >
      <TimeSlotFields form={form} />
    </FormDialogShell>
  );
}

/* ------------------------------------------------------------------ classrooms */

function ClassroomFields({ form }: { form: UseFormReturn<ClassroomValues> }) {
  return (
    <>
      <FormError message={form.formState.errors.root?.message} title="Could not save" />
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField
          id="classroom-name"
          label="Name"
          placeholder="Room 12"
          error={form.formState.errors.name?.message}
          {...form.register("name")}
        />
        <FormField
          id="classroom-building"
          label="Building"
          placeholder="Main block"
          error={form.formState.errors.building?.message}
          {...form.register("building")}
        />
        <FormField
          id="classroom-capacity"
          label="Seats (optional)"
          type="number"
          min={1}
          max={1000}
          description="Leave blank when the room size is not tracked."
          error={form.formState.errors.capacity?.message}
          {...form.register("capacity", {
            setValueAs: (value: string) => (value === "" ? null : Number(value)),
          })}
        />
      </div>
      <div className="flex items-center gap-2">
        <Checkbox
          id="classroom-active"
          checked={form.watch("is_active")}
          onCheckedChange={(checked) => form.setValue("is_active", checked === true)}
        />
        <Label htmlFor="classroom-active">Available for lessons</Label>
      </div>
    </>
  );
}

/** Creates or edits a physical room the grid can allocate. */
export function ClassroomDialog({ classroom }: { classroom?: Classroom }) {
  const [open, setOpen] = React.useState(false);
  const create = useCreateClassroom();
  const update = useUpdateClassroom();
  const form = useForm<ClassroomValues>({
    resolver: zodResolver(classroomSchema),
    defaultValues: classroomDefaults(classroom),
  });

  function handleOpenChange(next: boolean) {
    if (next) form.reset(classroomDefaults(classroom));
    setOpen(next);
  }

  const onSubmit = form.handleSubmit(async (values) => {
    try {
      if (classroom) {
        await update.mutateAsync({ id: classroom.id, data: values });
        toast.success("Classroom updated.");
      } else {
        await create.mutateAsync(values);
        toast.success("Classroom created.");
      }
      setOpen(false);
    } catch (error) {
      applyFieldErrors(
        form,
        error,
        ["name", "capacity", "building", "is_active"],
        "The classroom could not be saved.",
      );
    }
  });

  return (
    <FormDialogShell
      open={open}
      onOpenChange={handleOpenChange}
      trigger={
        classroom ? (
          <EditResourceButton label={classroom.name} />
        ) : (
          <AddResourceButton label="Classroom" />
        )
      }
      title={classroom ? `Edit ${classroom.name}` : "New classroom"}
      description="The grid will not double-book a room in the same period."
      pending={create.isPending || update.isPending}
      submitLabel={classroom ? "Save changes" : "Create classroom"}
      onSubmit={onSubmit}
    >
      <ClassroomFields form={form} />
    </FormDialogShell>
  );
}

/* ------------------------------------------------------------- class subjects */

export type PickerOptions = {
  levels: { id: string; name: string }[];
  subjects: { id: string; name: string }[];
  teachers: { id: string; full_name: string }[];
};

function ClassSubjectFields({
  form,
  levels,
  subjects,
  editing,
}: {
  form: UseFormReturn<ClassSubjectValues>;
  levels: PickerOptions["levels"];
  subjects: PickerOptions["subjects"];
  editing: boolean;
}) {
  return (
    <>
      <FormError message={form.formState.errors.root?.message} title="Could not save" />
      <div className="grid gap-4 sm:grid-cols-2">
        <SelectField
          id="class-subject-level"
          label="Class"
          value={form.watch("level")}
          onValueChange={(value) => form.setValue("level", value, { shouldValidate: true })}
          options={levels.map((item) => ({ value: item.id, label: item.name }))}
          placeholder="Choose a class"
          description={
            editing ? "Delete the link and add it again to change the pair." : undefined
          }
          disabled={editing}
          error={form.formState.errors.level?.message}
        />
        <SelectField
          id="class-subject-subject"
          label="Subject"
          value={form.watch("subject")}
          onValueChange={(value) => form.setValue("subject", value, { shouldValidate: true })}
          options={subjects.map((item) => ({ value: item.id, label: item.name }))}
          placeholder="Choose a subject"
          disabled={editing}
          error={form.formState.errors.subject?.message}
        />
      </div>
      <FormField
        id="class-subject-periods"
        label="Periods per week"
        type="number"
        min={1}
        max={40}
        description="The builder warns when a class exceeds this allowance."
        error={form.formState.errors.weekly_periods?.message}
        {...form.register("weekly_periods", { valueAsNumber: true })}
      />
      <div className="flex items-center gap-2">
        <Checkbox
          id="class-subject-active"
          checked={form.watch("is_active")}
          onCheckedChange={(checked) => form.setValue("is_active", checked === true)}
        />
        <Label htmlFor="class-subject-active">This class studies the subject this term</Label>
      </div>
    </>
  );
}

/** Maps a subject onto a class and sets its weekly allowance. */
export function ClassSubjectDialog({
  link,
  levels,
  subjects,
}: {
  link?: TimetableClassSubject;
  levels: PickerOptions["levels"];
  subjects: PickerOptions["subjects"];
}) {
  const [open, setOpen] = React.useState(false);
  const create = useCreateClassSubject();
  const update = useUpdateClassSubject();
  const form = useForm<ClassSubjectValues>({
    resolver: zodResolver(classSubjectSchema),
    defaultValues: classSubjectDefaults(link),
  });

  function handleOpenChange(next: boolean) {
    if (next) form.reset(classSubjectDefaults(link));
    setOpen(next);
  }

  const onSubmit = form.handleSubmit(async (values) => {
    try {
      if (link) {
        const payload: ClassSubjectUpdateInput = {
          weekly_periods: values.weekly_periods,
          is_active: values.is_active,
        };
        await update.mutateAsync({ id: link.id, data: payload });
        toast.success("Class subject updated.");
      } else {
        await create.mutateAsync(values);
        toast.success("Class subject linked.");
      }
      setOpen(false);
    } catch (error) {
      applyFieldErrors(
        form,
        error,
        ["level", "subject", "weekly_periods", "is_active"],
        "The class subject could not be saved.",
      );
    }
  });

  const label = link ? `${link.level.name} · ${link.subject.name}` : "Class subject";
  const missing = !levels.length ? "class" : !subjects.length ? "subject" : "";
  const disabledReason = missing
    ? `Add at least one ${missing} before linking a class subject.`
    : undefined;

  return (
    <FormDialogShell
      open={open}
      onOpenChange={handleOpenChange}
      trigger={
        link ? (
          <EditResourceButton label={label} />
        ) : (
          <AddResourceButton label="Class subject" disabledReason={disabledReason} />
        )
      }
      title={link ? `Edit ${label}` : "Link a subject to a class"}
      description="A class can only study a subject once, so pick a pair that is not already listed."
      pending={create.isPending || update.isPending}
      submitLabel={link ? "Save changes" : "Link subject"}
      onSubmit={onSubmit}
    >
      <ClassSubjectFields
        form={form}
        levels={levels}
        subjects={subjects}
        editing={Boolean(link)}
      />
    </FormDialogShell>
  );
}

/* --------------------------------------------------- teaching assignments */

function TeachingAssignmentFields({
  form,
  levels,
  subjects,
  teachers,
  editing,
}: {
  form: UseFormReturn<TeachingAssignmentValues>;
  levels: PickerOptions["levels"];
  subjects: PickerOptions["subjects"];
  teachers: PickerOptions["teachers"];
  editing: boolean;
}) {
  return (
    <>
      <FormError message={form.formState.errors.root?.message} title="Could not save" />
      <div className="grid gap-4 sm:grid-cols-2">
        <SelectField
          id="assignment-level"
          label="Class"
          value={form.watch("level")}
          onValueChange={(value) => form.setValue("level", value, { shouldValidate: true })}
          options={levels.map((item) => ({ value: item.id, label: item.name }))}
          placeholder="Choose a class"
          description={
            editing ? "Remove the assignment and add it again to change the pair." : undefined
          }
          disabled={editing}
          error={form.formState.errors.level?.message}
        />
        <SelectField
          id="assignment-subject"
          label="Subject"
          value={form.watch("subject")}
          onValueChange={(value) => form.setValue("subject", value, { shouldValidate: true })}
          options={subjects.map((item) => ({ value: item.id, label: item.name }))}
          placeholder="Choose a subject"
          disabled={editing}
          error={form.formState.errors.subject?.message}
        />
      </div>
      <SelectField
        id="assignment-teacher"
        label="Tutor"
        value={form.watch("teacher")}
        onValueChange={(value) => form.setValue("teacher", value, { shouldValidate: true })}
        options={teachers.map((item) => ({ value: item.id, label: item.full_name }))}
        placeholder="Choose a tutor"
        description={
          editing
            ? "Lessons already on a grid keep their tutor; new lessons use the new one."
            : "A class subject can only be assigned to one tutor."
        }
        error={form.formState.errors.teacher?.message}
      />
      <div className="flex items-center gap-2">
        <Checkbox
          id="assignment-active"
          checked={form.watch("is_active")}
          onCheckedChange={(checked) => form.setValue("is_active", checked === true)}
        />
        <Label htmlFor="assignment-active">Currently teaching this class subject</Label>
      </div>
    </>
  );
}

/** Assigns a tutor to a class subject. */
export function TeachingAssignmentDialog({
  assignment,
  levels,
  subjects,
  teachers,
}: {
  assignment?: TeachingAssignment;
  levels: PickerOptions["levels"];
  subjects: PickerOptions["subjects"];
  teachers: PickerOptions["teachers"];
}) {
  const [open, setOpen] = React.useState(false);
  const create = useCreateTeachingAssignment();
  const update = useUpdateTeachingAssignment();
  const form = useForm<TeachingAssignmentValues>({
    resolver: zodResolver(teachingAssignmentSchema),
    defaultValues: teachingAssignmentDefaults(assignment),
  });

  function handleOpenChange(next: boolean) {
    if (next) form.reset(teachingAssignmentDefaults(assignment));
    setOpen(next);
  }

  const onSubmit = form.handleSubmit(async (values) => {
    try {
      if (assignment) {
        const payload: TeachingAssignmentUpdateInput = {
          teacher: values.teacher,
          is_active: values.is_active,
        };
        await update.mutateAsync({ id: assignment.id, data: payload });
        toast.success("Assignment updated.");
      } else {
        await create.mutateAsync(values);
        toast.success("Assignment created.");
      }
      setOpen(false);
    } catch (error) {
      applyFieldErrors(
        form,
        error,
        ["level", "subject", "teacher", "is_active"],
        "The assignment could not be saved.",
      );
    }
  });

  const label = assignment
    ? `${assignment.teacher.full_name} · ${assignment.subject.name}`
    : "Teaching assignment";
  const missing = !levels.length
    ? "class"
    : !subjects.length
      ? "subject"
      : !teachers.length
        ? "tutor"
        : "";
  const disabledReason = missing
    ? `Add at least one ${missing} before assigning a tutor.`
    : undefined;

  return (
    <FormDialogShell
      open={open}
      onOpenChange={handleOpenChange}
      trigger={
        assignment ? (
          <EditResourceButton label={label} />
        ) : (
          <AddResourceButton label="Assignment" disabledReason={disabledReason} />
        )
      }
      title={assignment ? "Edit assignment" : "Assign a tutor"}
      description="Lesson entries pick their teacher from these assignments, keeping workloads consistent."
      pending={create.isPending || update.isPending}
      submitLabel={assignment ? "Save changes" : "Assign tutor"}
      onSubmit={onSubmit}
    >
      <TeachingAssignmentFields
        form={form}
        levels={levels}
        subjects={subjects}
        teachers={teachers}
        editing={Boolean(assignment)}
      />
    </FormDialogShell>
  );
}

