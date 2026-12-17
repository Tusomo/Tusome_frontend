"use client";

import { CheckCircle2, Save } from "lucide-react";
import * as React from "react";
import { toast } from "sonner";

import { SubmitButton } from "@/components/forms/submit-button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Textarea } from "@/components/ui/textarea";
import { describeError } from "@/lib/api/client";
import type {
  AnswerMarkInput,
  AttemptAnswerReview,
  CriterionMarkInput,
  MarkingCriterion,
  MarkingWorkspace,
} from "@/lib/api/types";
import { useSaveMarking } from "@/lib/query/marking";

type CriterionDraft = Record<string, string>;

type PartDraft = {
  marks: string;
  feedback: string;
  criteria: CriterionDraft;
};

type AnswerDraft = {
  marks: string;
  feedback: string;
  criteria: CriterionDraft;
  parts: Record<string, PartDraft>;
};

function savedCriterion(answer: AttemptAnswerReview, criterion: MarkingCriterion): string {
  const mark = answer.criterion_marks.find((row) => row.criterion === criterion.id);
  return mark ? String(mark.awarded_marks) : "";
}

function initialDraft(answer: AttemptAnswerReview): AnswerDraft {
  const parts: Record<string, PartDraft> = {};
  answer.question.parts.forEach((part) => {
    const saved = answer.part_answers.find((row) => row.part === part.id);
    parts[part.id] = {
      marks: saved?.awarded_marks != null ? String(saved.awarded_marks) : "",
      feedback: saved?.feedback ?? "",
      criteria: Object.fromEntries(
        answer.question.criteria
          .filter((criterion) => criterion.part === part.id)
          .map((criterion) => [criterion.id, savedCriterion(answer, criterion)]),
      ),
    };
  });

  return {
    marks: answer.awarded_marks != null ? String(answer.awarded_marks) : "",
    feedback: answer.feedback ?? "",
    criteria: Object.fromEntries(
      answer.question.criteria
        .filter((criterion) => criterion.part === null)
        .map((criterion) => [criterion.id, savedCriterion(answer, criterion)]),
    ),
    parts,
  };
}

function toNumber(value: string | undefined): number | null {
  const trimmed = (value ?? "").trim();
  if (trimmed === "") return null;
  const parsed = Number(trimmed);
  return Number.isFinite(parsed) ? parsed : null;
}

function criteriaRows(
  criteria: MarkingCriterion[],
  values: CriterionDraft,
): CriterionMarkInput[] {
  return criteria.map((criterion) => ({
    criterion: criterion.id,
    awarded_marks: toNumber(values[criterion.id]) ?? 0,
  }));
}

/** True when the marker has not typed a single rubric figure yet. */
function rubricIsBlank(criteria: MarkingCriterion[], values: CriterionDraft): boolean {
  return criteria.every((criterion) => toNumber(values[criterion.id]) === null);
}

function buildAnswerRow(answer: AttemptAnswerReview, draft: AnswerDraft): AnswerMarkInput {
  const partCriteria = (partId: string) =>
    answer.question.criteria.filter((criterion) => criterion.part === partId);

  if (answer.question.parts.length > 0) {
    return {
      answer: answer.id,
      feedback: draft.feedback,
      parts: answer.question.parts.map((part) => {
        const partDraft = draft.parts[part.id] ?? { marks: "", feedback: "", criteria: {} };
        const rubric = partCriteria(part.id);
        if (rubric.length > 0 && !rubricIsBlank(rubric, partDraft.criteria)) {
          return {
            part: part.id,
            feedback: partDraft.feedback,
            criteria: criteriaRows(rubric, partDraft.criteria),
          };
        }
        return {
          part: part.id,
          feedback: partDraft.feedback,
          awarded_marks: toNumber(partDraft.marks),
        };
      }),
    };
  }

  const rubric = answer.question.criteria.filter((criterion) => criterion.part === null);
  if (rubric.length > 0 && !rubricIsBlank(rubric, draft.criteria)) {
    return {
      answer: answer.id,
      feedback: draft.feedback,
      criteria: criteriaRows(rubric, draft.criteria),
    };
  }
  return {
    answer: answer.id,
    feedback: draft.feedback,
    awarded_marks: toNumber(draft.marks),
  };
}

type MarkingPanelProps = {
  workspace: MarkingWorkspace;
};

/** The right half of the workspace: rubric marks, part marks and feedback. */
export function MarkingPanel({ workspace }: MarkingPanelProps) {
  const save = useSaveMarking(workspace.attempt.id);
  const [drafts, setDrafts] = React.useState<Record<string, AnswerDraft>>(() =>
    Object.fromEntries(workspace.answers.map((answer) => [answer.id, initialDraft(answer)])),
  );
  const [feedback, setFeedback] = React.useState(workspace.attempt.feedback ?? "");
  const [notes, setNotes] = React.useState(workspace.session?.private_notes ?? "");

  function patchAnswer(answerId: string, patch: Partial<AnswerDraft>) {
    setDrafts((current) => ({
      ...current,
      [answerId]: { ...current[answerId], ...patch },
    }));
  }

  function patchPart(answerId: string, partId: string, patch: Partial<PartDraft>) {
    setDrafts((current) => {
      const answer = current[answerId];
      const part = answer.parts[partId] ?? { marks: "", feedback: "", criteria: {} };
      return {
        ...current,
        [answerId]: {
          ...answer,
          parts: { ...answer.parts, [partId]: { ...part, ...patch } },
        },
      };
    });
  }

  function submit(complete: boolean) {
    save.mutate(
      {
        answers: workspace.answers.map((answer) =>
          buildAnswerRow(answer, drafts[answer.id] ?? initialDraft(answer)),
        ),
        feedback,
        private_notes: notes,
        complete,
      },
      {
        onSuccess: () =>
          toast.success(complete ? "Marking completed." : "Marking progress saved."),
        onError: (error) =>
          toast.error(describeError(error, "The marks could not be saved.")),
      },
    );
  }

  const completed =
    workspace.attempt.status === "graded" ||
    workspace.attempt.status === "awaiting_publication";

  return (
    <div className="space-y-4">
      {workspace.answers.map((answer, index) => {
        const draft = drafts[answer.id] ?? initialDraft(answer);
        const { question } = answer;
        const partRubric = (partId: string) =>
          question.criteria.filter((criterion) => criterion.part === partId);
        const ownRubric = question.criteria.filter((criterion) => criterion.part === null);
        const ownRubricTotal = ownRubric.reduce(
          (sum, criterion) => sum + Number(criterion.max_marks),
          0,
        );

        return (
          <section key={answer.id} className="space-y-3 rounded-lg border border-border bg-card p-3">
            <header className="space-y-1">
              <h2 className="font-heading text-sm font-semibold">
                {index + 1}. {question.text}
              </h2>
              <p className="text-xs text-muted-foreground">
                {question.marks} marks
                {question.parts.length > 0 ? ` · ${question.parts.length} parts` : ""}
                {answer.auto_graded ? " · auto-marked" : ""}
              </p>
            </header>

            {answer.text_answer ? (
              <p className="whitespace-pre-wrap rounded-md bg-muted/50 p-2 text-xs">
                {answer.text_answer}
              </p>
            ) : null}

            {question.parts.map((part) => {
              const partDraft = draft.parts[part.id] ?? { marks: "", feedback: "", criteria: {} };
              const rubric = partRubric(part.id);
              const rubricTotal = rubric.reduce(
                (sum, criterion) => sum + Number(criterion.max_marks),
                0,
              );
              const typed = answer.part_answers.find((row) => row.part === part.id);

              return (
                <div key={part.id} className="space-y-2 rounded-md border border-border/70 p-2">
                  <div className="space-y-1">
                    <p className="text-xs font-medium">
                      ({part.label}) {part.prompt}
                    </p>
                    <p className="text-xs text-muted-foreground">{Number(part.marks)} marks</p>
                    {typed?.text_answer ? (
                      <p className="whitespace-pre-wrap rounded bg-muted/50 p-2 text-xs">
                        {typed.text_answer}
                      </p>
                    ) : null}
                  </div>

                  {rubric.length > 0 ? (
                    <div className="space-y-1.5">
                      <ul className="space-y-1.5">
                        {rubric.map((criterion) => (
                          <li key={criterion.id} className="flex items-center gap-2 text-xs">
                            <label
                              htmlFor={`criterion-${criterion.id}`}
                              className="min-w-0 flex-1 truncate"
                              title={criterion.guidance || criterion.label}
                            >
                              {criterion.label}
                            </label>
                            <Input
                              id={`criterion-${criterion.id}`}
                              type="number"
                              min={0}
                              max={Number(criterion.max_marks)}
                              step="0.5"
                              inputMode="decimal"
                              value={partDraft.criteria[criterion.id] ?? ""}
                              onChange={(event) =>
                                patchPart(answer.id, part.id, {
                                  criteria: {
                                    ...partDraft.criteria,
                                    [criterion.id]: event.target.value,
                                  },
                                })
                              }
                              className="w-20"
                              aria-label={`Marks for ${criterion.label}`}
                            />
                            <span className="w-10 shrink-0 text-right tabular-nums text-muted-foreground">
                              /{Number(criterion.max_marks)}
                            </span>
                          </li>
                        ))}
                      </ul>
                      {rubricTotal !== Number(part.marks) ? (
                        <p className="text-xs text-muted-foreground">
                          This rubric totals {rubricTotal} of {Number(part.marks)} marks, so
                          only the criteria above can be awarded here.
                        </p>
                      ) : null}
                    </div>
                  ) : (
                    <div className="flex items-center gap-2">
                      <Label htmlFor={`part-${part.id}`} className="text-xs">
                        Marks
                      </Label>
                      <Input
                        id={`part-${part.id}`}
                        type="number"
                        min={0}
                        max={Number(part.marks)}
                        step="0.5"
                        inputMode="decimal"
                        value={partDraft.marks}
                        onChange={(event) =>
                          patchPart(answer.id, part.id, { marks: event.target.value })
                        }
                        className="w-20"
                      />
                      <span className="text-xs text-muted-foreground">/ {Number(part.marks)}</span>
                    </div>
                  )}

                  <Textarea
                    rows={1}
                    value={partDraft.feedback}
                    onChange={(event) =>
                      patchPart(answer.id, part.id, { feedback: event.target.value })
                    }
                    placeholder={`Feedback on part (${part.label})`}
                    aria-label={`Feedback on part ${part.label}`}
                    className="min-h-8 text-xs"
                  />
                </div>
              );
            })}

            {question.parts.length === 0 ? (
              ownRubric.length > 0 ? (
                <>
                  <ul className="space-y-1.5">
                    {ownRubric.map((criterion) => (
                      <li key={criterion.id} className="flex items-center gap-2 text-xs">
                        <label
                          htmlFor={`criterion-${criterion.id}`}
                          className="min-w-0 flex-1 truncate"
                          title={criterion.guidance || criterion.label}
                        >
                          {criterion.label}
                        </label>
                        <Input
                          id={`criterion-${criterion.id}`}
                          type="number"
                          min={0}
                          max={Number(criterion.max_marks)}
                          step="0.5"
                          inputMode="decimal"
                          value={draft.criteria[criterion.id] ?? ""}
                          onChange={(event) =>
                            patchAnswer(answer.id, {
                              criteria: { ...draft.criteria, [criterion.id]: event.target.value },
                            })
                          }
                          className="w-20"
                          aria-label={`Marks for ${criterion.label}`}
                        />
                        <span className="w-10 shrink-0 text-right tabular-nums text-muted-foreground">
                          /{Number(criterion.max_marks)}
                        </span>
                      </li>
                    ))}
                  </ul>
                  {ownRubricTotal !== Number(question.marks) ? (
                    <p className="text-xs text-muted-foreground">
                      This rubric totals {ownRubricTotal} of {Number(question.marks)} marks, so
                      only the criteria above can be awarded here.
                    </p>
                  ) : null}
                </>
              ) : (
                <div className="flex items-center gap-2">
                  <Label htmlFor={`answer-${answer.id}`} className="text-xs">
                    Marks
                  </Label>
                  <Input
                    id={`answer-${answer.id}`}
                    type="number"
                    min={0}
                    max={question.marks}
                    step="0.5"
                    inputMode="decimal"
                    value={draft.marks}
                    onChange={(event) => patchAnswer(answer.id, { marks: event.target.value })}
                    className="w-20"
                  />
                  <span className="text-xs text-muted-foreground">/ {question.marks}</span>
                </div>
              )
            ) : null}

            <Textarea
              rows={2}
              value={draft.feedback}
              onChange={(event) => patchAnswer(answer.id, { feedback: event.target.value })}
              placeholder="Feedback for this question"
              aria-label={`Feedback for question ${index + 1}`}
            />
          </section>
        );
      })}

      <Separator />

      <div className="space-y-2">
        <Label htmlFor="marking-feedback">Overall feedback</Label>
        <Textarea
          id="marking-feedback"
          rows={3}
          value={feedback}
          onChange={(event) => setFeedback(event.target.value)}
          placeholder="What went well, and what to revise next."
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="marking-notes">Private notes (never shown to the student)</Label>
        <Textarea
          id="marking-notes"
          rows={2}
          value={notes}
          onChange={(event) => setNotes(event.target.value)}
          placeholder="Moderation comments, checklist reminders…"
        />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <SubmitButton
          type="button"
          variant="outline"
          pending={save.isPending}
          onClick={() => submit(false)}
        >
          <Save className="size-4" aria-hidden />
          Save progress
        </SubmitButton>
        <SubmitButton
          type="button"
          pending={save.isPending}
          disabled={completed}
          onClick={() => submit(true)}
        >
          <CheckCircle2 className="size-4" aria-hidden />
          {completed ? "Marking complete" : "Complete marking"}
        </SubmitButton>
      </div>
    </div>
  );
}

