"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Plus, Trash2 } from "lucide-react";
import * as React from "react";
import { useFieldArray, useForm, useWatch } from "react-hook-form";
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { describeError } from "@/lib/api/client";
import { useSubjectOptions } from "@/lib/query/academics";
import { useCreateQuestion } from "@/lib/query/assessments";
import {
  CHOICE_KINDS,
  QUESTION_DIFFICULTIES,
  QUESTION_KINDS,
  questionSchema,
  type QuestionValues,
} from "@/lib/validation/assessments";

function defaultsForQuestion(): QuestionValues {
  return {
    text: "",
    subject: "",
    topic: "",
    kind: "multiple_choice",
    difficulty: "medium",
    default_marks: 1,
    answer_key: "",
    explanation: "",
    choices: [
      { text: "", is_correct: true },
      { text: "", is_correct: false },
    ],
  };
}

export function QuestionFormDialog() {
  const [open, setOpen] = React.useState(false);
  const subjects = useSubjectOptions();
  const create = useCreateQuestion();

  const form = useForm<QuestionValues>({
    resolver: zodResolver(questionSchema),
    defaultValues: defaultsForQuestion(),
  });
  const { fields, append, remove } = useFieldArray({ control: form.control, name: "choices" });

  const kind = useWatch({ control: form.control, name: "kind" });
  const subjectId = useWatch({ control: form.control, name: "subject" });
  const topicId = useWatch({ control: form.control, name: "topic" });
  const difficulty = useWatch({ control: form.control, name: "difficulty" });
  const watchedChoices = useWatch({ control: form.control, name: "choices" });
  const usesChoices = CHOICE_KINDS.includes(kind as (typeof CHOICE_KINDS)[number]);
  const selectedSubject = subjects.data?.find((item) => item.id === subjectId);

  const onSubmit = form.handleSubmit(async (values) => {
    try {
      await create.mutateAsync({
        text: values.text,
        subject: values.subject,
        topic: values.topic === "" ? null : values.topic,
        kind: values.kind,
        difficulty: values.difficulty,
        default_marks: values.default_marks,
        answer_key: values.answer_key,
        explanation: values.explanation,
        choices: usesChoices ? values.choices : [],
      });
      toast.success("Question added to the bank.");
      setOpen(false);
      form.reset(defaultsForQuestion());
    } catch (error) {
      form.setError("root", {
        message: describeError(error, "The question could not be saved."),
      });
    }
  });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <Plus className="size-4" aria-hidden />
          New question
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Add a question</DialogTitle>
          <DialogDescription>
            Objective questions are marked automatically; essays are marked by hand.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={onSubmit} className="space-y-4">
          {form.formState.errors.root ? (
            <FormError message={form.formState.errors.root.message ?? ""} />
          ) : null}

          <div className="space-y-2">
            <Label htmlFor="question-text">Question</Label>
            <Textarea
              id="question-text"
              rows={3}
              placeholder="Ask one clear question."
              aria-invalid={Boolean(form.formState.errors.text)}
              {...form.register("text")}
            />
            {form.formState.errors.text ? (
              <p className="text-sm text-destructive">{form.formState.errors.text.message}</p>
            ) : null}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <SelectField
              id="question-subject"
              label="Subject"
              value={subjectId}
              onValueChange={(value) => {
                form.setValue("subject", value, { shouldValidate: true });
                form.setValue("topic", "");
              }}
              options={(subjects.data ?? []).map((item) => ({ value: item.id, label: item.name }))}
              placeholder="Choose a subject"
              error={form.formState.errors.subject?.message}
            />
            <SelectField
              id="question-topic"
              label="Topic"
              value={topicId}
              onValueChange={(value) => form.setValue("topic", value)}
              options={[
                { value: "", label: "No specific topic" },
                ...(selectedSubject?.topics ?? []).map((topic) => ({
                  value: topic.id,
                  label: topic.title,
                })),
              ]}
              error={form.formState.errors.topic?.message}
            />
            <SelectField
              id="question-kind"
              label="Type"
              value={kind}
              onValueChange={(value) => {
                const nextKind = value as QuestionValues["kind"];
                form.setValue("kind", nextKind, { shouldValidate: true });
                if (CHOICE_KINDS.includes(nextKind as (typeof CHOICE_KINDS)[number])) {
                  if (fields.length === 0) {
                    form.setValue("choices", [
                      { text: "", is_correct: true },
                      { text: "", is_correct: false },
                    ]);
                  }
                } else {
                  // The choices fieldset is hidden for short-answer/essay questions;
                  // clear it so a stale pair can't raise an invisible validation error.
                  form.setValue("choices", []);
                }
                if (nextKind !== "short_answer") {
                  // The answer-key input is hidden for every other type; clear it so
                  // the hidden "remove the answer key" error can't block submitting an essay.
                  form.setValue("answer_key", "");
                }
              }}
              description={
                kind === "essay"
                  ? "Essays are marked by hand — no choices or answer key are needed."
                  : undefined
              }
              options={[...QUESTION_KINDS]}
              error={form.formState.errors.kind?.message}
            />
            <SelectField
              id="question-difficulty"
              label="Difficulty"
              value={difficulty}
              onValueChange={(value) =>
                form.setValue("difficulty", value as QuestionValues["difficulty"])
              }
              options={[...QUESTION_DIFFICULTIES]}
              error={form.formState.errors.difficulty?.message}
            />
            <FormField
              id="question-marks"
              type="number"
              min={1}
              max={100}
              label="Default marks"
              error={form.formState.errors.default_marks?.message}
              {...form.register("default_marks", { valueAsNumber: true })}
            />
            {kind === "short_answer" ? (
              <FormField
                id="question-answer-key"
                label="Expected answer"
                placeholder="e.g. mitochondrion"
                description="Matched ignoring case and extra spaces."
                error={form.formState.errors.answer_key?.message}
                {...form.register("answer_key")}
              />
            ) : null}
          </div>

          {usesChoices ? (
            <fieldset className="space-y-3 rounded-lg border border-border p-4">
              <legend className="px-1 text-sm font-medium">Answer choices</legend>
              {fields.map((field, index) => (
                <div key={field.id} className="flex items-center gap-2">
                  <Checkbox
                    checked={watchedChoices?.[index]?.is_correct ?? false}
                    onCheckedChange={(checked) => {
                      fields.forEach((_, position) =>
                        form.setValue(`choices.${position}.is_correct`, position === index && checked === true),
                      );
                    }}
                    aria-label={`Mark choice ${index + 1} as correct`}
                  />
                  <Input
                    aria-label={`Choice ${index + 1}`}
                    placeholder={`Choice ${index + 1}`}
                    {...form.register(`choices.${index}.text`)}
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label={`Remove choice ${index + 1}`}
                    onClick={() => remove(index)}
                    disabled={fields.length <= 2}
                  >
                    <Trash2 className="size-4" aria-hidden />
                  </Button>
                </div>
              ))}
              <div className="flex items-center justify-between gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => append({ text: "", is_correct: false })}
                  disabled={fields.length >= 10}
                >
                  <Plus className="size-4" aria-hidden />
                  Add choice
                </Button>
                <p className="text-xs text-muted-foreground">
                  Tick exactly one choice as the correct answer.
                </p>
              </div>
              {form.formState.errors.choices?.message ? (
                <p className="text-sm text-destructive">{form.formState.errors.choices.message}</p>
              ) : null}
            </fieldset>
          ) : null}

          <div className="space-y-2">
            <Label htmlFor="question-explanation">Explanation (shown after marking)</Label>
            <Textarea
              id="question-explanation"
              rows={2}
              {...form.register("explanation")}
            />
            <p className="text-xs text-muted-foreground">Basic markdown is supported.</p>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
              disabled={create.isPending}
            >
              Cancel
            </Button>
            <SubmitButton pending={create.isPending}>Save question</SubmitButton>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

