"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { CalendarPlus } from "lucide-react";
import * as React from "react";
import { useForm, type UseFormReturn } from "react-hook-form";
import { toast } from "sonner";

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
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { describeError, toFieldErrors } from "@/lib/api/client";
import type { SubjectOption } from "@/lib/api/types";
import { useLevels, useSubjectOptions } from "@/lib/query/academics";
import { useCreateAssessment, type AssessmentInput } from "@/lib/query/assessments";
import {
  ASSESSMENT_KINDS,
  assessmentSchema,
  type AssessmentValues,
} from "@/lib/validation/assessments";

const FIELD_KEYS = [
  "title",
  "instructions",
  "kind",
  "subject",
  "topic",
  "academic_level",
  "opens_at",
  "closes_at",
  "duration_minutes",
  "pass_mark",
  "max_attempts",
] as const;

const OPTION_FIELDS = [
  ["shuffle_questions", "Shuffle question order for each student"],
  ["show_results_immediately", "Show scores as soon as the attempt is marked"],
  ["requires_subscription", "Only students with an active subscription may sit it"],
  ["allow_text_submission", "Assignments may be answered in the text box"],
  ["allow_file_submission", "Assignments may include uploaded files and photos"],
  ["allow_image_submission", "Students may upload photos or screenshots of their work"],
] as const;

function toLocalInput(offsetHours: number): string {
  const date = new Date(Date.now() + offsetHours * 60 * 60 * 1000);
  const pad = (part: number) => String(part).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours(),
  )}:${pad(date.getMinutes())}`;
}

export function defaultsForAssessment(): AssessmentValues {
  return {
    title: "",
    instructions: "",
    kind: "quiz",
    subject: "",
    topic: "",
    academic_level: "",
    opens_at: toLocalInput(0),
    closes_at: toLocalInput(24 * 7),
    duration_minutes: 30,
    pass_mark: 50,
    max_attempts: 1,
    shuffle_questions: false,
    show_results_immediately: true,
    requires_subscription: false,
    allow_text_submission: true,
    allow_file_submission: false,
    allow_image_submission: true,
  };
}

export function toAssessmentPayload(values: AssessmentValues): AssessmentInput {
  return {
    title: values.title,
    instructions: values.instructions,
    kind: values.kind,
    subject: values.subject,
    topic: values.topic === "" ? null : values.topic,
    academic_level: values.academic_level,
    opens_at: new Date(values.opens_at).toISOString(),
    closes_at: new Date(values.closes_at).toISOString(),
    duration_minutes: values.kind === "assignment" ? null : values.duration_minutes,
    pass_mark: values.pass_mark,
    max_attempts: values.max_attempts,
    shuffle_questions: values.shuffle_questions,
    show_results_immediately: values.show_results_immediately,
    requires_subscription: values.requires_subscription,
    allow_text_submission: values.allow_text_submission,
    allow_file_submission: values.allow_file_submission,
    allow_image_submission: values.allow_image_submission,
  };
}

function applyServerErrors(
  form: UseFormReturn<AssessmentValues>,
  error: unknown,
  fallback: string,
) {
  const fields = toFieldErrors(error);
  FIELD_KEYS.forEach((key) => {
    if (fields[key]) form.setError(key, { message: fields[key] });
  });
  if (Object.keys(fields).length === 0) {
    form.setError("root", { message: describeError(error, fallback) });
  }
}

type BodyProps = {
  form: UseFormReturn<AssessmentValues>;
  onSubmit: () => void;
  pending: boolean;
  subjects: SubjectOption[];
  onCancel: () => void;
};

function AssessmentFormBody({ form, onSubmit, pending, subjects, onCancel }: BodyProps) {
  const kind = form.watch("kind");
  const levels = useLevels();
  const selectedSubject = subjects.find((item) => item.id === form.watch("subject"));
  const levelOptions = [
    { value: "", label: "Every level" },
    ...(levels.data ?? []).map((level) => ({ value: level.slug, label: level.name })),
  ];
  const topicOptions = [
    { value: "", label: "No specific topic" },
    ...(selectedSubject?.topics ?? []).map((topic) => ({ value: topic.id, label: topic.title })),
  ];
  const isAssignment = kind === "assignment";

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      {form.formState.errors.root ? (
        <FormError message={form.formState.errors.root.message ?? ""} />
      ) : null}

      <FormField
        id="assessment-title"
        label="Title"
        placeholder="e.g. Algebra end-of-topic quiz"
        error={form.formState.errors.title?.message}
        {...form.register("title")}
      />

      <div className="grid gap-4 sm:grid-cols-2">
        <SelectField
          id="assessment-kind"
          label="Type"
          value={kind}
          onValueChange={(value) =>
            form.setValue("kind", value as AssessmentValues["kind"], { shouldValidate: true })
          }
          options={[...ASSESSMENT_KINDS]}
          error={form.formState.errors.kind?.message}
          description={isAssignment ? "Assignments are untimed." : "Quizzes can be timed."}
        />
        <SelectField
          id="assessment-level"
          label="Academic level"
          value={form.watch("academic_level")}
          onValueChange={(value) => form.setValue("academic_level", value)}
          options={levelOptions}
          error={form.formState.errors.academic_level?.message}
        />
        <SelectField
          id="assessment-subject"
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
          id="assessment-topic"
          label="Topic"
          value={form.watch("topic")}
          onValueChange={(value) => form.setValue("topic", value)}
          options={topicOptions}
          error={form.formState.errors.topic?.message}
        />
        <FormField
          id="assessment-opens"
          type="datetime-local"
          label="Opens"
          error={form.formState.errors.opens_at?.message}
          {...form.register("opens_at")}
        />
        <FormField
          id="assessment-closes"
          type="datetime-local"
          label="Closes"
          error={form.formState.errors.closes_at?.message}
          {...form.register("closes_at")}
        />
        <FormField
          id="assessment-duration"
          type="number"
          min={5}
          max={240}
          label="Time limit (minutes)"
          disabled={isAssignment}
          description={isAssignment ? "Assignments are always untimed." : "Leave 5–240 minutes."}
          error={form.formState.errors.duration_minutes?.message}
          {...form.register("duration_minutes", {
            setValueAs: (value) => (value === "" || value === null ? null : Number(value)),
          })}
        />
        <FormField
          id="assessment-pass-mark"
          type="number"
          min={0}
          max={100}
          label="Pass mark (%)"
          error={form.formState.errors.pass_mark?.message}
          {...form.register("pass_mark", { valueAsNumber: true })}
        />
        <FormField
          id="assessment-attempts"
          type="number"
          min={1}
          max={10}
          label="Attempts allowed"
          error={form.formState.errors.max_attempts?.message}
          {...form.register("max_attempts", { valueAsNumber: true })}
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="assessment-instructions">Instructions</Label>
        <Textarea
          id="assessment-instructions"
          rows={4}
          placeholder="What should students know before they start?"
          aria-invalid={Boolean(form.formState.errors.instructions)}
          {...form.register("instructions")}
        />
        {form.formState.errors.instructions ? (
          <p className="text-sm text-destructive">{form.formState.errors.instructions.message}</p>
        ) : null}
        <p className="text-xs text-muted-foreground">Basic markdown is supported.</p>
      </div>


      <fieldset className="space-y-3 rounded-lg border border-border p-4">
        <legend className="px-1 text-sm font-medium">Options</legend>
        {OPTION_FIELDS.map(([field, label]) => (
          <label key={field} className="flex items-start gap-2 text-sm">
            <Checkbox
              checked={form.watch(field)}
              onCheckedChange={(checked) => form.setValue(field, checked === true)}
              aria-label={label}
            />
            <span>{label}</span>
          </label>
        ))}
      </fieldset>

      <DialogFooter>
        <Button type="button" variant="outline" onClick={onCancel} disabled={pending}>
          Cancel
        </Button>
        <SubmitButton pending={pending}>Create assessment</SubmitButton>
      </DialogFooter>
    </form>
  );
}

/** Opens a draft assessment; questions are added from the builder afterwards. */
export function AssessmentFormDialog() {
  const [open, setOpen] = React.useState(false);
  const subjects = useSubjectOptions();
  const create = useCreateAssessment();
  const form = useForm<AssessmentValues>({
    resolver: zodResolver(assessmentSchema),
    defaultValues: defaultsForAssessment(),
  });

  const onSubmit = form.handleSubmit(async (values) => {
    try {
      await create.mutateAsync(toAssessmentPayload(values));
      toast.success("Draft assessment created. Add questions next.");
      setOpen(false);
      form.reset(defaultsForAssessment());
    } catch (error) {
      applyServerErrors(form, error, "The assessment could not be created.");
    }
  });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <CalendarPlus className="size-4" aria-hidden />
          New assessment
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Create an assessment</DialogTitle>
          <DialogDescription>
            It starts as a draft. Publish once the questions and audience are ready.
          </DialogDescription>
        </DialogHeader>
        <AssessmentFormBody
          form={form}
          onSubmit={onSubmit}
          pending={create.isPending}
          subjects={subjects.data ?? []}
          onCancel={() => setOpen(false)}
        />
      </DialogContent>
    </Dialog>
  );
}

