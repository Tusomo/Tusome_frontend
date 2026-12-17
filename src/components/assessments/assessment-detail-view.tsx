"use client";

import {
  Archive,
  ArrowLeft,
  CalendarClock,
  Copy,
  FileText,
  Lock,
  Send,
  Trash2,
  Users,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import * as React from "react";
import { toast } from "sonner";

import { AssessmentAnalyticsPanel } from "@/components/assessments/assessment-analytics-panel";
import { AssessmentFileUploadDialog } from "@/components/assessments/assessment-file-upload-dialog";
import { AssessmentSubmissionsPanel } from "@/components/assessments/assessment-submissions-panel";
import { AttachmentOpenButton } from "@/components/assessments/attachment-open-button";
import { QuestionPickerDialog } from "@/components/assessments/question-picker-dialog";
import { TargetDialog } from "@/components/assessments/target-dialog";
import { ConfirmDialog } from "@/components/console/confirm-dialog";
import { Markdown } from "@/components/console/markdown";
import { PageHeader } from "@/components/console/page-header";
import { EmptyBlock, ErrorBlock, LoadingBlock } from "@/components/console/query-state";
import { AssessmentStatusBadge } from "@/components/console/status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { describeError } from "@/lib/api/client";
import type { AssessmentDetail, StudentAssessment } from "@/lib/api/types";
import { formatDateTime } from "@/lib/format";
import {
  useAssessment,
  useAssessmentAction,
  useDuplicateAssessment,
  useRemoveQuestion,
} from "@/lib/query/assessments";

/**
 * The detail endpoint answers with two different shapes: the authoring detail
 * (targets, questions, versions) and the student briefing. A dual-role account
 * or a cached student payload must never reach the authoring layout.
 */
function isAssessmentDetail(
  value: AssessmentDetail | StudentAssessment,
): value is AssessmentDetail {
  return Array.isArray((value as AssessmentDetail | undefined)?.questions);
}

export function AssessmentDetailView({
  assessmentId,
  basePath = "/tutor/assessments",
}: {
  assessmentId: string;
  basePath?: string;
}) {
  const { data, isPending, isError, refetch } = useAssessment(assessmentId);
  const publish = useAssessmentAction("publish");
  const close = useAssessmentAction("close");
  const archive = useAssessmentAction("archive");
  const publishResults = useAssessmentAction("publish-results");
  const remove = useAssessmentAction("delete");
  const removeQuestion = useRemoveQuestion();
  const duplicate = useDuplicateAssessment();
  const router = useRouter();

  if (isPending) return <LoadingBlock rows={5} label="Loading assessment" />;
  if (isError || !data) {
    return (
      <ErrorBlock message="We could not load this assessment." onRetry={() => refetch()} />
    );
  }
  if (!isAssessmentDetail(data)) {
    return (
      <EmptyBlock
        title="Nothing to author here"
        description="This assessment is shown as a student briefing. Open it with the tutor or admin account that owns it to edit its questions and audience."
        action={
          <Button asChild variant="outline" size="sm">
            <Link href={basePath}>All assessments</Link>
          </Button>
        }
      />
    );
  }

  const assessment = data;
  const targets = assessment.targets ?? [];
  const questions = assessment.questions ?? [];
  const files = assessment.files ?? [];
  const isDraft = assessment.status === "draft";

  function run(
    mutation: ReturnType<typeof useAssessmentAction>,
    success: string,
    failure: string,
  ) {
    mutation.mutate(assessment.id, {
      onSuccess: () => toast.success(success),
      onError: (error) => toast.error(describeError(error, failure)),
    });
  }

  return (
    <div className="space-y-6">
      <div>
        <Button asChild variant="ghost" size="sm" className="mb-3">
          <Link href={basePath}>
            <ArrowLeft className="size-4" aria-hidden />
            All assessments
          </Link>
        </Button>
        <PageHeader
          eyebrow={`${assessment.kind_label} · ${assessment.subject.name}`}
          title={assessment.title}
          description={`${assessment.question_count} questions · ${assessment.total_marks} marks · pass mark ${assessment.pass_mark}%`}
          actions={
            <>
              <AssessmentStatusBadge status={assessment.window_state} />
              {isDraft ? (
                <Button
                  onClick={() => run(publish, "Assessment published.", "Publishing failed.")}
                  disabled={publish.isPending}
                >
                  <Send className="size-4" aria-hidden />
                  Publish
                </Button>
              ) : null}
              {assessment.status === "published" ? (
                <>
                  {!assessment.show_results_immediately ? (
                    <Button
                      variant="outline"
                      onClick={() =>
                        run(publishResults, "Results released.", "Releasing results failed.")
                      }
                      disabled={publishResults.isPending}
                    >
                      Release results
                    </Button>
                  ) : null}
                  <ConfirmDialog
                    trigger={
                      <Button variant="outline">
                        <Lock className="size-4" aria-hidden />
                        Close
                      </Button>
                    }
                    title="Close this assessment?"
                    description="Open attempts are submitted automatically and students can no longer start it."
                    confirmLabel="Close assessment"
                    pending={close.isPending}
                    onConfirm={() => run(close, "Assessment closed.", "Closing failed.")}
                  />
                </>
              ) : null}
              {assessment.status !== "archived" ? (
                <ConfirmDialog
                  trigger={
                    <Button variant="ghost">
                      <Archive className="size-4" aria-hidden />
                      Archive
                    </Button>
                  }
                  title="Archive this assessment?"
                  description="Archived assessments stay on record but leave the student catalogue."
                  confirmLabel="Archive"
                  pending={archive.isPending}
                  onConfirm={() => run(archive, "Assessment archived.", "Archiving failed.")}
                />
              ) : null}
              <Button
                variant="ghost"
                disabled={duplicate.isPending}
                onClick={() =>
                  duplicate.mutate(
                    { assessmentId: assessment.id },
                    {
                      onSuccess: (copy) => {
                        toast.success("Draft copy created.");
                        router.push(`${basePath}/${copy.id}`);
                      },
                      onError: (error) =>
                        toast.error(describeError(error, "The assessment was not copied.")),
                    },
                  )
                }
              >
                <Copy className="size-4" aria-hidden />
                Duplicate
              </Button>
              <ConfirmDialog
                trigger={
                  <Button variant="ghost" className="text-destructive">
                    <Trash2 className="size-4" aria-hidden />
                    Delete
                  </Button>
                }
                title="Delete this draft?"
                description="Only assessments without attempts can be deleted. This cannot be undone."
                confirmLabel="Delete"
                destructive
                pending={remove.isPending}
                onConfirm={() => run(remove, "Assessment deleted.", "Deleting failed.")}
              />
            </>
          }
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-base">Overview</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            {assessment.instructions ? (
              <Markdown className="text-muted-foreground">{assessment.instructions}</Markdown>
            ) : (
              <p className="text-muted-foreground">No instructions were added.</p>
            )}
            <dl className="grid gap-3 sm:grid-cols-2">
              <div>
                <dt className="text-xs uppercase tracking-wide text-muted-foreground">Opens</dt>
                <dd>{formatDateTime(assessment.opens_at)}</dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-wide text-muted-foreground">Closes</dt>
                <dd>{formatDateTime(assessment.closes_at)}</dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-wide text-muted-foreground">
                  Time limit
                </dt>
                <dd>
                  {assessment.duration_minutes
                    ? `${assessment.duration_minutes} minutes`
                    : "Untimed"}
                </dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-wide text-muted-foreground">Attempts</dt>
                <dd>{assessment.max_attempts} per student</dd>
              </div>
            </dl>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Users className="size-4" aria-hidden />
              Audience
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <p className="text-muted-foreground">
              {targets.length === 0
                ? assessment.academic_level
                  ? `Every student in ${assessment.academic_level_label ?? assessment.academic_level}.`
                  : "Every student who can see this subject."
                : `${targets.length} target${targets.length === 1 ? "" : "s"}.`}
            </p>
            <TargetDialog assessment={assessment} />
            <p className="text-xs text-muted-foreground">
              {assessment.requires_subscription
                ? "Requires an active subscription."
                : "No subscription required."}
            </p>
          </CardContent>
        </Card>
      </div>


      <section className="space-y-3" aria-labelledby="questions-heading">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="questions-heading" className="font-heading text-lg font-semibold">
            Questions ({questions.length})
          </h2>
          {isDraft ? <QuestionPickerDialog assessment={assessment} /> : null}
        </div>

        {questions.length === 0 ? (
          <Card>
            <CardContent className="space-y-2 p-6 text-sm">
              <p className="font-medium">No questions yet</p>
              <p className="text-muted-foreground">
                This brief can still be published: students read it, open the attachments and
                upload their work. Add questions from your bank if you also want online answers.
              </p>
            </CardContent>
          </Card>
        ) : (
          <ol className="space-y-3">
            {questions.map((question, index) => (
              <li key={question.question}>
                <Card>
                  <CardContent className="space-y-3 p-4">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="space-y-1">
                        <p className="font-medium">
                          {index + 1}. {question.text}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {question.kind_label} · {question.marks} marks · {question.difficulty}
                        </p>
                      </div>
                      {isDraft ? (
                        <Button
                          variant="ghost"
                          size="sm"
                          aria-label={`Remove question ${index + 1}`}
                          onClick={() =>
                            removeQuestion.mutate(
                              { assessmentId: assessment.id, questionId: question.question },
                              {
                                onSuccess: () => toast.success("Question removed."),
                                onError: (error) =>
                                  toast.error(
                                    describeError(error, "The question could not be removed."),
                                  ),
                              },
                            )
                          }
                        >
                          <Trash2 className="size-4" aria-hidden />
                          Remove
                        </Button>
                      ) : null}
                    </div>

                    {(question.choices ?? []).length > 0 ? (
                      <ul className="grid gap-1 text-sm sm:grid-cols-2">
                        {(question.choices ?? []).map((choice) => (
                          <li
                            key={choice.id}
                            className={
                              choice.is_correct
                                ? "rounded-md border border-primary/40 bg-primary/5 px-2 py-1"
                                : "rounded-md border border-border px-2 py-1"
                            }
                          >
                            {choice.text}
                            {choice.is_correct ? (
                              <span className="ml-2 text-xs text-primary">correct</span>
                            ) : null}
                          </li>
                        ))}
                      </ul>
                    ) : null}

                    {(question.files ?? []).length > 0 ? (
                      <ul className="space-y-1">
                        {(question.files ?? []).map((file) => (
                          <li
                            key={file.id}
                            className="flex flex-wrap items-center gap-2 text-xs"
                          >
                            <FileText className="size-3.5 text-muted-foreground" aria-hidden />
                            <span className="font-medium">
                              {file.title || file.original_name}
                            </span>
                            <span className="text-muted-foreground">{file.kind_label}</span>
                            <AttachmentOpenButton file={file} label="Open" noun="question" />
                          </li>
                        ))}
                      </ul>
                    ) : null}

                    {question.answer_key ? (
                      <p className="text-xs text-muted-foreground">
                        Expected answer: {question.answer_key}
                      </p>
                    ) : null}
                    {question.explanation ? (
                      <div className="space-y-1">
                        <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                          Explanation
                        </p>
                        <Markdown className="text-muted-foreground">
                          {question.explanation}
                        </Markdown>
                      </div>
                    ) : null}
                  </CardContent>
                </Card>
              </li>
            ))}
          </ol>
        )}
      </section>


      <section className="space-y-3" aria-labelledby="documents-heading">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="documents-heading" className="font-heading text-lg font-semibold">
            Documents
          </h2>
          <AssessmentFileUploadDialog assessmentId={assessment.id} />
        </div>
        <Card>
          <CardContent className="space-y-3 p-4 text-sm">
            {files.length === 0 ? (
              <p className="text-muted-foreground">
                No briefs or attachments yet. Upload a brief so students know what to do.
              </p>
            ) : (
              <ul className="space-y-2">
                {files.map((file) => (
                  <li key={file.id} className="flex flex-wrap items-center gap-2">
                    <FileText className="size-4 text-muted-foreground" aria-hidden />
                    <span className="font-medium">{file.title}</span>
                    <span className="text-xs text-muted-foreground">{file.kind_label}</span>
                    <AttachmentOpenButton file={file} label="Open" noun="brief" />
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </section>

      <AssessmentAnalyticsPanel
        assessmentId={assessment.id}
        enabled={assessment.status !== "draft"}
      />

      <section className="space-y-3" aria-labelledby="submissions-heading">
        <h2 id="submissions-heading" className="font-heading text-lg font-semibold">
          Submissions
        </h2>
        <AssessmentSubmissionsPanel
          assessmentId={assessment.id}
          enabled={assessment.status !== "draft"}
          basePath={basePath}
        />
      </section>

      <Card>
        <CardContent className="flex flex-wrap items-center gap-2 p-4 text-sm text-muted-foreground">
          <CalendarClock className="size-4" aria-hidden />
          Created {formatDateTime(assessment.created_at)}
          {assessment.published_at
            ? ` · published ${formatDateTime(assessment.published_at)}`
            : ""}
        </CardContent>
      </Card>
    </div>
  );
}

