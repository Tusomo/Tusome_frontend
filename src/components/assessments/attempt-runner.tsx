"use client";

import { AlertTriangle, Clock, FileText, Send } from "lucide-react";
import * as React from "react";
import { toast } from "sonner";

import { AttemptTimer } from "@/components/assessments/attempt-timer";
import { AttachmentOpenButton } from "@/components/assessments/attachment-open-button";
import { PaperSubmissionPanel } from "@/components/assessments/paper-submission-panel";
import { ConfirmDialog } from "@/components/console/confirm-dialog";
import { Markdown } from "@/components/console/markdown";
import { ErrorBlock, LoadingBlock } from "@/components/console/query-state";
import { AttemptStatusBadge } from "@/components/console/status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { describeError } from "@/lib/api/client";
import type { StudentQuestion } from "@/lib/api/types";
import { useAttempt, useSaveAnswers, useSubmitAttempt } from "@/lib/query/assessments";

type AnswerDraft = { choices: string[]; text: string };

function draftFromServer(question: StudentQuestion): AnswerDraft {
  return { choices: question.saved_choice_ids, text: question.saved_text };
}

/** The exam runner: autosave, countdown and a single explicit submit. */
export function AttemptRunner({ attemptId }: { attemptId: string }) {
  const { data, isPending, isError, refetch } = useAttempt(attemptId);
  const saveAnswers = useSaveAnswers();
  const submit = useSubmitAttempt();

  const [drafts, setDrafts] = React.useState<Record<string, AnswerDraft>>({});
  const hydratedFor = React.useRef<string | null>(null);

  const attempt = data && "questions" in data ? data : null;

  React.useEffect(() => {
    if (!attempt || hydratedFor.current === attempt.id) return;
    hydratedFor.current = attempt.id;
    setDrafts(
      Object.fromEntries(attempt.questions.map((question) => [question.question, draftFromServer(question)])),
    );
  }, [attempt]);

  const isOpen = attempt?.status === "in_progress";

  React.useEffect(() => {
    if (!attempt || !isOpen) return;
    const rows = attempt.questions.map((question) => ({
      question: question.question,
      choices: drafts[question.question]?.choices ?? [],
      text_answer: drafts[question.question]?.text ?? "",
    }));
    const timer = window.setTimeout(() => {
      saveAnswers.mutate(
        { attemptId: attempt.id, answers: rows },
        { onError: (error) => toast.error(describeError(error, "Autosave failed.")) },
      );
    }, 1200);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [drafts]);

  if (isPending) return <LoadingBlock rows={4} label="Loading attempt" />;
  if (isError || !data) {
    return <ErrorBlock message="We could not load this attempt." onRetry={() => refetch()} />;
  }
  if (!attempt) {
    return <ErrorBlock message="This attempt could not be read." onRetry={() => refetch()} />;
  }

  const activeAttempt = attempt;

  function handleSubmit() {
    submit.mutate(activeAttempt.id, {
      onSuccess: () => toast.success("Attempt submitted."),
      onError: (error) => toast.error(describeError(error, "The attempt could not be submitted.")),
    });
  }

  const answeredCount = attempt.questions.filter((question) => {
    const draft = drafts[question.question];
    return draft ? draft.choices.length > 0 || draft.text.trim() !== "" : false;
  }).length;
  const acceptsUploads =
    attempt.assessment.allow_file_submission || attempt.assessment.allow_image_submission;
  const documents = attempt.documents ?? [];

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader className="gap-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle className="text-base">{attempt.assessment.title}</CardTitle>
            <AttemptStatusBadge status={attempt.status} />
          </div>
          <div className="flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
            <span className="flex items-center gap-1">
              <Clock className="size-4" aria-hidden />
              Attempt {attempt.attempt_number}
            </span>
            <span>
              {answeredCount} of {attempt.questions.length} answered
            </span>
          </div>
        </CardHeader>
        <CardContent className="flex flex-wrap items-center justify-between gap-3">
          {isOpen ? (
            <AttemptTimer remainingSeconds={attempt.remaining_seconds} onExpire={handleSubmit} />
          ) : (
            <p className="text-sm text-muted-foreground">
              Submitted {attempt.submitted_at ? new Date(attempt.submitted_at).toLocaleString() : ""}
            </p>
          )}
          {isOpen ? (
            <ConfirmDialog
              trigger={
                <Button>
                  <Send className="size-4" aria-hidden />
                  Submit attempt
                </Button>
              }
              title="Submit your attempt?"
              description="You cannot change your answers afterwards."
              confirmLabel="Submit"
              pending={submit.isPending}
              onConfirm={handleSubmit}
            />
          ) : null}
        </CardContent>
      </Card>

      {documents.length > 0 ? (
        <Card>
          <CardHeader className="gap-1">
            <CardTitle className="flex items-center gap-2 text-base">
              <FileText className="size-4" aria-hidden />
              Supporting documents
            </CardTitle>
            <p className="text-xs text-muted-foreground">
              The brief and any attached reading for this assessment.
            </p>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2 text-sm">
              {documents.map((file) => (
                <li key={file.id} className="flex flex-wrap items-center gap-2">
                  <FileText className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                  <span className="font-medium">{file.title}</span>
                  <span className="text-xs text-muted-foreground">{file.kind_label}</span>
                  <AttachmentOpenButton file={file} label="Open" noun="brief" />
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      ) : null}

      {attempt.questions.length === 0 ? (
        <Card>
          <CardContent className="space-y-2 p-6 text-sm">
            <p className="font-medium">No questions to answer</p>
            <p className="text-muted-foreground">
              {acceptsUploads
                ? "Read the brief above, then upload your work below to submit."
                : "This assessment only shares a brief. Read it above, then submit to close your attempt."}
            </p>
          </CardContent>
        </Card>
      ) : null}

      <ol className="space-y-3">
        {attempt.questions.map((question, index) => {
          const draft = drafts[question.question] ?? { choices: [], text: "" };
          const multi = question.kind === "multiple_choice" || question.kind === "true_false";
          const typed = attempt.assessment.allow_text_submission;
          const parts = question.parts ?? [];
          const files = question.files ?? [];
          return (
            <li key={question.question}>
              <Card>
                <CardHeader className="gap-1">
                  <CardTitle className="text-base">
                    {index + 1}. {question.text}
                  </CardTitle>
                  <p className="text-xs text-muted-foreground">
                    {question.marks} {question.marks === 1 ? "mark" : "marks"}
                  </p>
                </CardHeader>
                <CardContent className="space-y-2">
                  {question.scenario ? (
                    <div className="space-y-1 rounded-md border border-border bg-muted/40 p-3 text-sm">
                      <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                        Scenario
                      </p>
                      {question.scenario_format === "markdown" ? (
                        <Markdown>{question.scenario}</Markdown>
                      ) : (
                        <p className="whitespace-pre-wrap">{question.scenario}</p>
                      )}
                    </div>
                  ) : null}

                  {parts.length > 0 ? (
                    <ol className="space-y-1 text-sm">
                      {parts.map((part) => (
                        <li key={part.id} className="flex flex-wrap items-baseline gap-2">
                          <span className="font-medium">{part.label}</span>
                          <span className="min-w-0 flex-1 text-muted-foreground">
                            {part.prompt}
                          </span>
                          <span className="text-xs tabular-nums text-muted-foreground">
                            {part.marks} marks
                          </span>
                        </li>
                      ))}
                    </ol>
                  ) : null}

                  {files.length > 0 ? (
                    <ul className="space-y-2">
                      {files.map((file) => {
                        const part = parts.find((item) => item.id === file.part);
                        return (
                          <li
                            key={file.id}
                            className="flex flex-wrap items-center gap-2 rounded-md border border-border p-2 text-sm"
                          >
                            <FileText
                              className="size-4 shrink-0 text-muted-foreground"
                              aria-hidden
                            />
                            <span className="min-w-0 flex-1">
                              <span className="block truncate font-medium">
                                {file.title || file.original_name}
                              </span>
                              <span className="block text-xs text-muted-foreground">
                                {file.kind_label}
                                {part ? ` · part ${part.label}` : ""}
                              </span>
                            </span>
                            <AttachmentOpenButton file={file} label="Open" noun="question" />
                          </li>
                        );
                      })}
                    </ul>
                  ) : null}

                  {!typed ? (
                    <p className="text-sm text-muted-foreground">
                      Answer this question on paper and upload your pages below.
                    </p>
                  ) : multi ? (
                    <fieldset className="space-y-2">
                      <legend className="sr-only">Choose one answer</legend>
                      {question.choices.map((choice) => {
                        const checked = draft.choices.includes(choice.id);
                        return (
                          <label
                            key={choice.id}
                            className={
                              checked
                                ? "flex cursor-pointer items-center gap-2 rounded-md border border-primary bg-primary/5 px-3 py-2 text-sm"
                                : "flex cursor-pointer items-center gap-2 rounded-md border border-border px-3 py-2 text-sm"
                            }
                          >
                            <Input
                              type="radio"
                              name={`question-${question.question}`}
                              className="size-4"
                              checked={checked}
                              disabled={!isOpen}
                              onChange={() =>
                                setDrafts((current) => ({
                                  ...current,
                                  [question.question]: {
                                    choices: [choice.id],
                                    text: current[question.question]?.text ?? "",
                                  },
                                }))
                              }
                            />
                            <span>{choice.text}</span>
                          </label>
                        );
                      })}
                    </fieldset>
                  ) : (
                    <div className="space-y-1">
                      <Label htmlFor={`answer-${question.question}`} className="sr-only">
                        Your answer
                      </Label>
                      <Textarea
                        id={`answer-${question.question}`}
                        rows={question.kind === "essay" ? 6 : 2}
                        value={draft.text}
                        disabled={!isOpen}
                        onChange={(event) =>
                          setDrafts((current) => ({
                            ...current,
                            [question.question]: {
                              choices: current[question.question]?.choices ?? [],
                              text: event.target.value,
                            },
                          }))
                        }
                        placeholder="Type your answer"
                      />
                    </div>
                  )}

                  {attempt.results_released ? (
                    <div className="space-y-1 rounded-md bg-muted/50 p-3 text-xs">
                      <p className="font-medium">
                        {question.awarded_marks ?? 0} of {question.marks} marks
                        {question.is_correct === true ? " · correct" : ""}
                      </p>
                      {question.answer_key ? <p>Expected: {question.answer_key}</p> : null}
                      {question.explanation ? <Markdown>{question.explanation}</Markdown> : null}
                      {question.feedback ? (
                        <div className="space-y-1">
                          <p className="font-medium">Marker feedback</p>
                          <Markdown>{question.feedback}</Markdown>
                        </div>
                      ) : null}
                    </div>
                  ) : null}
                </CardContent>
              </Card>
            </li>
          );
        })}
      </ol>

      {isOpen && acceptsUploads ? (
        <PaperSubmissionPanel
          attempt={attempt}
          onSubmit={handleSubmit}
          submitting={submit.isPending}
        />
      ) : null}

      {attempt.results_released ? (
        <Card>
          <CardContent className="space-y-1 p-4">
            <p className="font-heading text-2xl font-semibold tabular-nums">
              {attempt.score} / {attempt.max_score} ({attempt.percentage}%)
            </p>
            <p className="text-sm text-muted-foreground">
              {attempt.passed ? "Passed" : "Not yet at the pass mark"}
            </p>
            {attempt.feedback ? (
              <Markdown className="text-muted-foreground">{attempt.feedback}</Markdown>
            ) : null}
          </CardContent>
        </Card>
      ) : attempt.status !== "in_progress" ? (
        <Card>
          <CardContent className="flex items-start gap-2 p-4 text-sm text-muted-foreground">
            <AlertTriangle className="mt-0.5 size-4" aria-hidden />
            Your attempt is in. Marks appear here once your tutor releases them.
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}

