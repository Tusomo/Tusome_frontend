"use client";

import { ArrowLeft, CheckCircle2, Circle, Trophy } from "lucide-react";
import Link from "next/link";

import { Markdown } from "@/components/console/markdown";
import { ErrorBlock, LoadingBlock } from "@/components/console/query-state";
import { StudentPageHero } from "@/components/student/student-page-hero";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useResult } from "@/lib/query/assessments";

/**
 * One released attempt. The server decides what is visible here: before release
 * this endpoint returns 404, so the page never guesses.
 */
export function ResultDetailView({ assessmentId }: { assessmentId: string }) {
  const result = useResult(assessmentId);

  if (result.isPending) return <LoadingBlock rows={4} label="Loading result" />;
  if (result.isError || !result.data) {
    return (
      <>
        <Button asChild variant="ghost" size="sm" className="mb-3">
          <Link href="/student/results">
            <ArrowLeft className="size-4" aria-hidden />
            All results
          </Link>
        </Button>
        <ErrorBlock
          message="These results have not been released yet."
          onRetry={() => result.refetch()}
        />
      </>
    );
  }

  const attempt = result.data;

  return (
    <div className="space-y-6">
      <Button asChild variant="ghost" size="sm">
        <Link href="/student/results">
          <ArrowLeft className="size-4" aria-hidden />
          All results
        </Link>
      </Button>

      <StudentPageHero
        eyebrow={attempt.assessment.subject.name}
        title={attempt.assessment.title}
        description={`Attempt ${attempt.attempt_number} · ${attempt.status_label}`}
        icon={Trophy}
        stats={[
          { label: "Score", value: `${attempt.score} / ${attempt.max_score}` },
          { label: "Percentage", value: `${attempt.percentage}%` },
          { label: "Pass mark", value: `${attempt.assessment.pass_mark}%` },
        ]}
        actions={
          <Badge
            variant={attempt.passed ? "default" : "secondary"}
            className="bg-primary-foreground/15 text-primary-foreground ring-1 ring-primary-foreground/25"
          >
            {attempt.passed ? "Passed" : "Not passed"}
          </Badge>
        }
      />

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Score</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          <p className="font-heading text-3xl font-semibold tabular-nums">
            {attempt.score} / {attempt.max_score}
          </p>
          <p className="text-sm text-muted-foreground">
            {attempt.percentage}% · pass mark {attempt.assessment.pass_mark}%
          </p>
          {attempt.feedback ? (
            <div className="rounded-md bg-muted/50 p-3">
              <Markdown>{attempt.feedback}</Markdown>
            </div>
          ) : null}
        </CardContent>
      </Card>

      <section className="space-y-3" aria-labelledby="review-heading">
        <h2 id="review-heading" className="font-heading text-lg font-semibold">
          Question review
        </h2>
        <ol className="space-y-3">
          {attempt.questions.map((question, index) => (
            <li key={question.question}>
              <Card>
                <CardHeader className="gap-1">
                  <CardTitle className="flex items-start gap-2 text-base">
                    {question.is_correct ? (
                      <CheckCircle2 className="mt-0.5 size-4 text-primary" aria-hidden />
                    ) : (
                      <Circle className="mt-0.5 size-4 text-muted-foreground" aria-hidden />
                    )}
                    <span>
                      {index + 1}. {question.text}
                    </span>
                  </CardTitle>
                  <p className="text-xs text-muted-foreground">
                    {question.awarded_marks ?? 0} of {question.marks} marks
                  </p>
                </CardHeader>
                <CardContent className="space-y-2 text-sm">
                  <p className="whitespace-pre-wrap rounded-md bg-muted/50 p-3">
                    {question.saved_text ||
                      (question.saved_choice_ids.length > 0
                        ? question.choices
                            .filter((choice) => question.saved_choice_ids?.includes(choice.id))
                            .map((choice) => choice.text)
                            .join(", ")
                        : "No answer given")}
                  </p>
                  {question.answer_key ? (
                    <p className="text-muted-foreground">Expected answer: {question.answer_key}</p>
                  ) : null}
                  {question.explanation ? (
                    <Markdown className="text-muted-foreground">
                      {question.explanation}
                    </Markdown>
                  ) : null}
                  {question.feedback ? (
                    <div className="space-y-1 text-muted-foreground">
                      <p className="text-xs font-medium uppercase tracking-wide">
                        Marker feedback
                      </p>
                      <Markdown>{question.feedback}</Markdown>
                    </div>
                  ) : null}
                </CardContent>
              </Card>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
