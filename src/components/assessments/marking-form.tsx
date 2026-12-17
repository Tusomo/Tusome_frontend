"use client";

import { CheckCircle2, FileText, RotateCcw, Save } from "lucide-react";
import * as React from "react";
import { toast } from "sonner";

import { AttachmentOpenButton } from "@/components/assessments/attachment-open-button";
import { SubmitButton } from "@/components/forms/submit-button";
import { Markdown } from "@/components/console/markdown";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { describeError } from "@/lib/api/client";
import type { AttemptDetail } from "@/lib/api/types";
import { useGradeAttempt, useReturnAttempt } from "@/lib/query/assessments";

/**
 * Marker workspace: one row per frozen question, pre-filled with any marks the
 * auto-marker already awarded.
 */
export function MarkingForm({ attempt }: { attempt: AttemptDetail }) {
  const grade = useGradeAttempt();
  const returnAttempt = useReturnAttempt();
  const [marks, setMarks] = React.useState<Record<string, number>>(() =>
    Object.fromEntries(
      attempt.answers.map((answer) => [answer.question.id, Number(answer.awarded_marks ?? 0)]),
    ),
  );
  const [feedback, setFeedback] = React.useState(attempt.feedback ?? "");

  function handleSave() {
    grade.mutate(
      {
        attemptId: attempt.id,
        feedback,
        answers: attempt.answers.map((answer) => ({
          question: answer.question.id,
          awarded_marks: marks[answer.question.id] ?? 0,
        })),
      },
      {
        onSuccess: () => toast.success("Marks saved."),
        onError: (error) => toast.error(describeError(error, "The marks could not be saved.")),
      },
    );
  }

  function handleReturn() {
    returnAttempt.mutate(
      { attemptId: attempt.id, feedback },
      {
        onSuccess: () => toast.success("Attempt returned to the student."),
        onError: (error) =>
          toast.error(describeError(error, "The attempt could not be returned.")),
      },
    );
  }

  return (
    <div className="space-y-4">
      {attempt.answers.map((answer, index) => (
        <Card key={answer.id}>
          <CardHeader className="gap-1">
            <CardTitle className="text-base">
              {index + 1}. {answer.question.text}
            </CardTitle>
            <p className="text-xs text-muted-foreground">
              {answer.question.kind.replaceAll("_", " ")} · {answer.question.marks} marks
              {answer.auto_graded ? " · auto-marked" : ""}
            </p>
          </CardHeader>
          <CardContent className="space-y-3">
            {answer.question.choices.length > 0 ? (
              <ul className="space-y-1 text-sm">
                {answer.question.choices.map((choice) => (
                  <li
                    key={choice.id}
                    className="flex items-center gap-2 rounded-md border border-border px-2 py-1"
                  >
                    <span
                      aria-hidden
                      className={
                        answer.question.correct_choice_ids.includes(choice.id)
                          ? "size-2 rounded-full bg-primary"
                          : "size-2 rounded-full bg-muted"
                      }
                    />
                    <span>{choice.text}</span>
                    {answer.question.correct_choice_ids.includes(choice.id) ? (
                      <span className="ml-auto text-xs text-muted-foreground">correct</span>
                    ) : null}
                  </li>
                ))}
              </ul>
            ) : null}

            {answer.question.scenario ? (
              <div className="space-y-1 rounded-md border border-border bg-muted/40 p-3 text-sm">
                <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  Scenario
                </p>
                {answer.question.scenario_format === "markdown" ? (
                  <Markdown>{answer.question.scenario}</Markdown>
                ) : (
                  <p className="whitespace-pre-wrap">{answer.question.scenario}</p>
                )}
              </div>
            ) : null}

            {(answer.question.files ?? []).length > 0 ? (
              <ul className="space-y-1">
                {(answer.question.files ?? []).map((file) => (
                  <li key={file.id} className="flex flex-wrap items-center gap-2 text-xs">
                    <FileText className="size-3.5 text-muted-foreground" aria-hidden />
                    <span className="font-medium">{file.title || file.original_name}</span>
                    <span className="text-muted-foreground">{file.kind_label}</span>
                    <AttachmentOpenButton file={file} label="Open" noun="question" />
                  </li>
                ))}
              </ul>
            ) : null}

            <div className="space-y-1">
              <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                Student answer
              </p>
              <p className="whitespace-pre-wrap rounded-md bg-muted/50 p-3 text-sm">
                {answer.text_answer || "— no text answer —"}
              </p>
              {answer.question.answer_key ? (
                <p className="text-xs text-muted-foreground">
                  Expected: {answer.question.answer_key}
                </p>
              ) : null}
            </div>

            <div className="flex flex-wrap items-end gap-3">
              <div className="space-y-1">
                <Label htmlFor={`marks-${answer.id}`}>Marks awarded</Label>
                <Input
                  id={`marks-${answer.id}`}
                  type="number"
                  min={0}
                  max={answer.question.marks}
                  step="0.5"
                  value={marks[answer.question.id] ?? 0}
                  onChange={(event) =>
                    setMarks((current) => ({
                      ...current,
                      [answer.question.id]: Number(event.target.value),
                    }))
                  }
                  className="w-24"
                />
              </div>
              <p className="text-xs text-muted-foreground">out of {answer.question.marks}</p>
            </div>
          </CardContent>
        </Card>
      ))}

      <div className="space-y-2">
        <Label htmlFor="attempt-feedback">Overall feedback</Label>
        <Textarea
          id="attempt-feedback"
          rows={4}
          value={feedback}
          onChange={(event) => setFeedback(event.target.value)}
          placeholder="What went well, and what to revise next."
        />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <SubmitButton pending={grade.isPending} onClick={handleSave} type="button">
          <Save className="size-4" aria-hidden />
          Save marks
        </SubmitButton>
        <SubmitButton
          variant="outline"
          type="button"
          pending={returnAttempt.isPending}
          onClick={handleReturn}
          disabled={attempt.status !== "graded" && attempt.status !== "submitted"}
        >
          {attempt.status === "returned" ? (
            <CheckCircle2 className="size-4" aria-hidden />
          ) : (
            <RotateCcw className="size-4" aria-hidden />
          )}
          Return to student
        </SubmitButton>
      </div>
    </div>
  );
}

