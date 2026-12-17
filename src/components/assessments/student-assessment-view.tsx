"use client";

import { ArrowLeft, FileText, Play } from "lucide-react";
import Link from "next/link";
import * as React from "react";
import { toast } from "sonner";

import { AttemptRunner } from "@/components/assessments/attempt-runner";
import { AttachmentOpenButton } from "@/components/assessments/attachment-open-button";
import { Markdown } from "@/components/console/markdown";
import { ErrorBlock, LoadingBlock } from "@/components/console/query-state";
import { AssessmentStatusBadge } from "@/components/console/status-badge";
import { StudentPageHero } from "@/components/student/student-page-hero";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { describeError } from "@/lib/api/client";
import type { StudentAssessment } from "@/lib/api/types";
import { formatDateTime } from "@/lib/format";
import { useAssessment, useStartAttempt } from "@/lib/query/assessments";

/** Student briefing page; becomes the runner once an attempt exists. */
export function StudentAssessmentView({ assessmentId }: { assessmentId: string }) {
  const { data, isPending, isError, refetch } = useAssessment(assessmentId);
  const start = useStartAttempt();
  const [startedAttemptId, setStartedAttemptId] = React.useState<string | null>(null);

  if (isPending) return <LoadingBlock rows={4} label="Loading assessment" />;
  if (isError || !data) {
    return (
      <ErrorBlock message="We could not load this assessment." onRetry={() => refetch()} />
    );
  }

  const assessment = data as StudentAssessment;
  const attemptId = startedAttemptId ?? assessment.active_attempt_id;

  if (attemptId) {
    return (
      <div className="space-y-4">
        <Button asChild variant="ghost" size="sm">
          <Link href="/student/assessments">
            <ArrowLeft className="size-4" aria-hidden />
            All assessments
          </Link>
        </Button>
        <AttemptRunner attemptId={attemptId} />
      </div>
    );
  }

  function handleStart() {
    start.mutate(assessment.id, {
      onSuccess: (attempt) => {
        setStartedAttemptId(attempt.id);
        toast.success("Good luck — the clock has started.");
      },
      onError: (error) => toast.error(describeError(error, "The attempt could not be started.")),
    });
  }

  const blockedReason =
    assessment.subscription && !assessment.subscription.allowed
      ? assessment.subscription.message
      : assessment.window_state === "upcoming"
        ? `This assessment opens ${formatDateTime(assessment.opens_at)}.`
        : assessment.window_state === "expired"
          ? "This assessment has closed."
          : assessment.attempts_used >= assessment.max_attempts
            ? "You have used all your attempts for this assessment."
            : null;

  return (
    <div className="space-y-6">
      <Button asChild variant="ghost" size="sm">
        <Link href="/student/assessments">
          <ArrowLeft className="size-4" aria-hidden />
          All assessments
        </Link>
      </Button>

      <StudentPageHero
        eyebrow={`${assessment.kind_label} · ${assessment.subject.name}`}
        title={assessment.title}
        description={`${assessment.question_count} questions · ${assessment.total_marks} marks · pass mark ${assessment.pass_mark}%`}
        icon={FileText}
        stats={[
          { label: "Questions", value: String(assessment.question_count) },
          { label: "Total marks", value: String(assessment.total_marks) },
          {
            label: "Attempts",
            value: `${assessment.attempts_used} of ${assessment.max_attempts}`,
          },
          {
            label: "Time limit",
            value: assessment.duration_minutes ? `${assessment.duration_minutes} min` : "Untimed",
          },
        ]}
        actions={<AssessmentStatusBadge status={assessment.window_state} />}
      />

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Before you start</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          {assessment.instructions ? (
            <Markdown className="text-muted-foreground">{assessment.instructions}</Markdown>
          ) : (
            <p className="text-muted-foreground">No special instructions.</p>
          )}
          <dl className="grid gap-3 sm:grid-cols-2">
            <div>
              <dt className="text-xs uppercase tracking-wide text-muted-foreground">Closes</dt>
              <dd>{formatDateTime(assessment.closes_at)}</dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wide text-muted-foreground">Time limit</dt>
              <dd>
                {assessment.duration_minutes
                  ? `${assessment.duration_minutes} minutes`
                  : "Untimed"}
              </dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wide text-muted-foreground">Attempts</dt>
              <dd>
                {assessment.attempts_used} of {assessment.max_attempts} used
              </dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wide text-muted-foreground">Marking</dt>
              <dd>
                {assessment.show_results_immediately
                  ? "Results appear as soon as marking finishes."
                  : "Your tutor releases results when everyone has finished."}
              </dd>
            </div>
          </dl>

          {(assessment.files ?? []).length > 0 ? (
            <div className="space-y-2">
              <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                Brief and attachments
              </p>
              <ul className="space-y-2">
                {(assessment.files ?? []).map((file) => (
                  <li key={file.id} className="flex flex-wrap items-center gap-2">
                    <FileText className="size-4 text-muted-foreground" aria-hidden />
                    <span>{file.title}</span>
                    <span className="text-xs text-muted-foreground">{file.kind_label}</span>
                    <AttachmentOpenButton file={file} label="Open" noun="brief" />
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          {assessment.allow_file_submission || assessment.allow_image_submission ? (
            <p className="text-sm text-muted-foreground">
              During the attempt you can upload photos or screenshots of your working, or a PDF
              file.
            </p>
          ) : null}

          {blockedReason ? (
            <p className="rounded-md border border-border bg-muted/50 p-3 text-sm text-muted-foreground">
              {blockedReason}
            </p>
          ) : null}

          <Button onClick={handleStart} disabled={!assessment.can_attempt || start.isPending}>
            <Play className="size-4" aria-hidden />
            Start attempt
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
