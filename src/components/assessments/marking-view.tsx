"use client";

import { ArrowLeft } from "lucide-react";
import Link from "next/link";

import { MarkingForm } from "@/components/assessments/marking-form";
import { PageHeader } from "@/components/console/page-header";
import { ErrorBlock, LoadingBlock } from "@/components/console/query-state";
import { AttemptStatusBadge } from "@/components/console/status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import type { AttemptDetail } from "@/lib/api/types";
import { formatDateTime } from "@/lib/format";
import { useAttempt } from "@/lib/query/assessments";

export function MarkingView({
  attemptId,
  basePath = "/tutor/assessments",
}: {
  attemptId: string;
  basePath?: string;
}) {
  const { data, isPending, isError, refetch } = useAttempt(attemptId);

  if (isPending) return <LoadingBlock rows={4} label="Loading submission" />;
  if (isError || !data || !("answers" in data)) {
    return (
      <ErrorBlock message="We could not load this submission." onRetry={() => refetch()} />
    );
  }

  const attempt = data as AttemptDetail;

  return (
    <div className="space-y-6">
      <Button asChild variant="ghost" size="sm">
        <Link href={`${basePath}/${attempt.assessment.id}`}>
          <ArrowLeft className="size-4" aria-hidden />
          Back to assessment
        </Link>
      </Button>

      <PageHeader
        eyebrow="Submission"
        title={`${attempt.student.full_name} · attempt ${attempt.attempt_number}`}
        description={`${attempt.assessment.title} · submitted ${formatDateTime(attempt.submitted_at)}`}
        actions={<AttemptStatusBadge status={attempt.status} />}
      />

      <Card>
        <CardContent className="flex flex-wrap items-center gap-4 p-4 text-sm">
          <span className="tabular-nums">
            {attempt.score} / {attempt.max_score} ({Number(attempt.percentage).toFixed(0)}%)
          </span>
          {attempt.files.length > 0 ? (
            <span className="text-muted-foreground">
              {attempt.files.length} attached file{attempt.files.length === 1 ? "" : "s"}
            </span>
          ) : null}
          {attempt.graded_by ? (
            <span className="text-muted-foreground">Marked by {attempt.graded_by}</span>
          ) : null}
        </CardContent>
      </Card>

      <MarkingForm attempt={attempt} />
    </div>
  );
}
