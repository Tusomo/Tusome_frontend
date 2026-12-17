"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { CalendarPlus, Pencil } from "lucide-react";
import * as React from "react";
import { useForm, type UseFormReturn } from "react-hook-form";
import { toast } from "sonner";

import { TopicDialog } from "@/components/academics/topic-dialog";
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
import { Textarea } from "@/components/ui/textarea";
import { describeError, toFieldErrors } from "@/lib/api/client";
import type { ClassDetail, Level, SubjectOption } from "@/lib/api/types";
import { useLevels, useSubjectOptions } from "@/lib/query/academics";
import { useCreateClass, useUpdateClass, type ClassInput } from "@/lib/query/classes";
import { useTutorDirectory } from "@/lib/query/reports";
import { classSchema, type ClassValues } from "@/lib/validation/classes";

function toLocalInput(value?: string | null): string {
  const date = value ? new Date(value) : new Date(Date.now() + 24 * 60 * 60 * 1000);
  const pad = (part: number) => String(part).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours(),
  )}:${pad(date.getMinutes())}`;
}

export function defaultsForClass(classItem?: ClassDetail): ClassValues {
  return {
    title: classItem?.title ?? "",
    description: classItem?.description ?? "",
    subject: classItem?.subject.id ?? "",
    level: classItem?.level?.id ?? "",
    topic: classItem?.topic?.id ?? "",
    starts_at: toLocalInput(classItem?.starts_at),
    duration_minutes: classItem?.duration_minutes ?? 60,
    capacity: classItem?.capacity ?? 30,
    requires_subscription: classItem?.requires_subscription ?? true,
    recording_enabled: classItem?.recording_enabled ?? true,
  };
}

export function toClassPayload(values: ClassValues): ClassInput {
  return {
    title: values.title,
    description: values.description,
    subject: values.subject,
    level: values.level,
    topic: values.topic === "" ? null : values.topic,
    starts_at: new Date(values.starts_at).toISOString(),
    duration_minutes: values.duration_minutes,
    capacity: values.capacity,
    requires_subscription: values.requires_subscription,
    recording_enabled: values.recording_enabled,
  };
}

type ClassFormBodyProps = {
  form: UseFormReturn<ClassValues>;
  onSubmit: () => void;
  pending: boolean;
  subjects: SubjectOption[];
  levels: Level[];
  submitLabel: string;
  onCancel: () => void;
  extra?: React.ReactNode;
};

function ClassFormBody({
  form,
  onSubmit,
  pending,
  subjects,
  levels,
  submitLabel,
  onCancel,
  extra,
}: ClassFormBodyProps) {
  const selectedSubject = subjects.find((item) => item.id === form.watch("subject"));
  const topicOptions = [
    { value: "", label: "No specific topic" },
    ...(selectedSubject?.topics ?? []).map((topic) => ({ value: topic.id, label: topic.title })),
  ];

  return (
    <form onSubmit={onSubmit} className="space-y-4" noValidate>
      <FormError message={form.formState.errors.root?.message} title="Could not save" />

      <FormField
        id="class-title"
        label="Title"
        error={form.formState.errors.title?.message}
        {...form.register("title")}
      />

      <div className="grid gap-4 sm:grid-cols-2">
        {extra}
        <SelectField
          id="class-subject"
          label="Subject"
          value={form.watch("subject")}
          onValueChange={(value) => {
            form.setValue("subject", value, { shouldValidate: true });
            form.setValue("topic", "");
          }}
          options={subjects.map((item) => ({ value: item.id, label: item.name }))}
          placeholder="Choose a subject"
          error={form.formState.errors.subject?.message}
        />
        <SelectField
          id="class-topic"
          label="Topic"
          value={form.watch("topic")}
          onValueChange={(value) => form.setValue("topic", value)}
          options={topicOptions}
          disabled={!selectedSubject}
        />
        {selectedSubject ? (
          <div className="sm:col-span-2">
            {/* A tutor can label the class with a topic they just created; the
                topic query is invalidated by the mutation, so the option list
                refreshes on its own. */}
            <TopicDialog
              subjectId={selectedSubject.id}
              subjectName={selectedSubject.name}
              label="New topic"
              onSaved={(topic) => form.setValue("topic", topic.id)}
            />
          </div>
        ) : null}
        <SelectField
          id="class-level"
          label="Class level"
          value={form.watch("level")}
          onValueChange={(value) => form.setValue("level", value, { shouldValidate: true })}
          options={levels.map((level) => ({ value: level.id, label: level.name }))}
          placeholder="Choose a class level"
          description="The grade group this session is designed for."
          error={form.formState.errors.level?.message}
        />
        <FormField
          id="class-starts-at"
          label="Starts at"
          type="datetime-local"
          error={form.formState.errors.starts_at?.message}
          {...form.register("starts_at")}
        />
        <FormField
          id="class-duration"
          label="Duration (minutes)"
          type="number"
          min={15}
          max={240}
          error={form.formState.errors.duration_minutes?.message}
          {...form.register("duration_minutes", { valueAsNumber: true })}
        />
        <FormField
          id="class-capacity"
          label="Seats"
          type="number"
          min={1}
          max={500}
          error={form.formState.errors.capacity?.message}
          {...form.register("capacity", { valueAsNumber: true })}
        />
      </div>

      <p className="rounded-lg border border-border bg-muted/40 p-3 text-sm text-muted-foreground">
        Every class opens in the in-page Zoom classroom, so students never need a meeting link,
        number or passcode. Press Join inside the join window on the class day and the room opens
        for you.
      </p>

      <div className="space-y-1">
        <Label htmlFor="class-description">Description</Label>
        <Textarea id="class-description" rows={3} {...form.register("description")} />
        {form.formState.errors.description ? (
          <p className="text-sm text-destructive">{form.formState.errors.description.message}</p>
        ) : null}
      </div>

      <div className="flex items-center gap-2">
        <Checkbox
          id="class-requires-subscription"
          checked={form.watch("requires_subscription")}
          onCheckedChange={(checked) => form.setValue("requires_subscription", checked === true)}
        />
        <Label htmlFor="class-requires-subscription">Only students with an active plan</Label>
      </div>

      <div className="flex items-center gap-2">
        <Checkbox
          id="class-recording"
          checked={form.watch("recording_enabled")}
          onCheckedChange={(checked) => form.setValue("recording_enabled", checked === true)}
        />
        <Label htmlFor="class-recording">Record this lesson</Label>
      </div>
      <p className="text-xs text-muted-foreground">
        Recording needs cloud recording on the Zoom account. When it is unavailable the class
        simply runs without a recording; nothing blocks the lesson.
      </p>

      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <SubmitButton pending={pending}>{submitLabel}</SubmitButton>
      </div>
    </form>
  );
}

const FIELD_KEYS = [
  "title",
  "subject",
  "level",
  "starts_at",
  "capacity",
  "duration_minutes",
] as const;

function applyServerErrors(form: UseFormReturn<ClassValues>, error: unknown, fallback: string) {
  const fields = toFieldErrors(error);
  FIELD_KEYS.forEach((key) => {
    if (fields[key]) form.setError(key, { message: fields[key] });
  });
  if (Object.keys(fields).length === 0) {
    form.setError("root", { message: describeError(error, fallback) });
  }
}

/** Schedules a new class for the signed-in tutor (administrators may pick a tutor). */
export function ClassFormDialog({ allowTutorSelection = false }: { allowTutorSelection?: boolean }) {
  const [open, setOpen] = React.useState(false);
  const [tutorId, setTutorId] = React.useState("");
  const subjects = useSubjectOptions();
  const levels = useLevels();
  const tutors = useTutorDirectory();
  const create = useCreateClass();
  const form = useForm<ClassValues>({
    resolver: zodResolver(classSchema),
    defaultValues: defaultsForClass(),
  });

  const approvedTutors = (tutors.data ?? [])
    .filter((tutor) => tutor.approval_status === "approved")
    .map((tutor) => ({
      value: tutor.id,
      label: tutor.full_name || tutor.email,
    }));

  const onSubmit = form.handleSubmit(async (values) => {
    try {
      await create.mutateAsync({
        ...toClassPayload(values),
        ...(tutorId ? { tutor: tutorId } : {}),
      });
      toast.success("Class scheduled.");
      setOpen(false);
      form.reset(defaultsForClass());
    } catch (error) {
      applyServerErrors(form, error, "The class could not be scheduled.");
    }
  });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <CalendarPlus className="size-4" aria-hidden />
          Schedule class
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Schedule a class</DialogTitle>
          <DialogDescription>
            Students enter only through the join window, which issues a one-time invitation
            for each of them; no meeting link is ever posted on the class. Enrolled students
            are notified if you cancel.
          </DialogDescription>
        </DialogHeader>
        <ClassFormBody
          form={form}
          onSubmit={onSubmit}
          pending={create.isPending}
          subjects={subjects.data ?? []}
          levels={levels.data ?? []}
          submitLabel="Schedule class"
          onCancel={() => setOpen(false)}
          extra={
            allowTutorSelection ? (
              <SelectField
                id="class-tutor"
                label="Tutor"
                value={tutorId}
                onValueChange={setTutorId}
                options={approvedTutors}
                placeholder="Choose an approved tutor"
                description="Only tutors assigned to the subject can host it."
              />
            ) : null
          }
        />
      </DialogContent>
    </Dialog>
  );
}

/** Edits an existing class; the caller supplies the loaded detail payload. */
export function ClassEditDialog({ classItem }: { classItem: ClassDetail }) {
  const [open, setOpen] = React.useState(false);
  const subjects = useSubjectOptions();
  const levels = useLevels();
  const update = useUpdateClass();
  const form = useForm<ClassValues>({
    resolver: zodResolver(classSchema),
    defaultValues: defaultsForClass(classItem),
  });

  const onSubmit = form.handleSubmit(async (values) => {
    try {
      await update.mutateAsync({ id: classItem.id, ...toClassPayload(values) });
      toast.success("Class updated.");
      setOpen(false);
    } catch (error) {
      applyServerErrors(form, error, "The class could not be updated.");
    }
  });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="sm">
          <Pencil className="size-4" aria-hidden />
          Edit
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Edit {classItem.title}</DialogTitle>
          <DialogDescription>
            Changes are only possible before the class starts.
          </DialogDescription>
        </DialogHeader>
        <ClassFormBody
          form={form}
          onSubmit={onSubmit}
          pending={update.isPending}
          subjects={subjects.data ?? []}
          levels={levels.data ?? []}
          submitLabel="Save changes"
          onCancel={() => setOpen(false)}
        />
      </DialogContent>
    </Dialog>
  );
}

