"use client";

import { ClipboardCheck } from "lucide-react";
import Link from "next/link";
import * as React from "react";

import { FilterBar } from "@/components/console/filter-bar";
import { FilterChips, FilterSearch } from "@/components/console/filter-controls";
import { PaginationControls } from "@/components/console/pagination-controls";
import { EmptyBlock, ErrorBlock, LoadingBlock } from "@/components/console/query-state";
import { AssessmentStatusBadge } from "@/components/console/status-badge";
import { StudentPageHero } from "@/components/student/student-page-hero";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useAssessments } from "@/lib/query/assessments";
import { formatDateTime } from "@/lib/format";
import { cn } from "@/lib/utils";

const FILTERS = [
  { value: "", label: "All" },
  { value: "open", label: "Open now" },
  { value: "quiz", label: "Quizzes" },
  { value: "assignment", label: "Assignments" },
] as const;

/** Rotating top-border accents so a long grid still reads as colourful. */
const CARD_ACCENTS = [
  "border-t-sr-purple",
  "border-t-sr-green",
  "border-t-sr-orange",
  "border-t-sr-pink",
  "border-t-primary",
] as const;


export function StudentAssessmentsView() {
  const [page, setPage] = React.useState(1);
  const [filter, setFilter] = React.useState<(typeof FILTERS)[number]["value"]>("");
  const [search, setSearch] = React.useState("");
  const [term, setTerm] = React.useState("");

  React.useEffect(() => {
    const timer = window.setTimeout(() => {
      setTerm(search.trim());
      setPage(1);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [search]);

  const assessments = useAssessments({
    page,
    search: term || undefined,
    open: filter === "open" ? true : undefined,
    kind: filter === "quiz" || filter === "assignment" ? filter : undefined,
  });

  return (
    <div className="space-y-6">
      <StudentPageHero
        eyebrow="Student"
        title="Assessments"
        description="Quizzes, assignments and practice papers your tutors have released to you."
        icon={ClipboardCheck}
        stats={
          assessments.data
            ? [{ label: "Assessments available", value: String(assessments.data.count) }]
            : undefined
        }
      />

      <FilterBar>
        <FilterSearch
          id="student-assessment-search"
          value={search}
          onChange={setSearch}
          placeholder="Search assessments"
          label="Search assessments"
        />
        <FilterChips
          label="Filter"
          value={filter}
          options={FILTERS}
          onChange={(value) => {
            setFilter(value as (typeof FILTERS)[number]["value"]);
            setPage(1);
          }}
        />
      </FilterBar>

      {assessments.isPending ? <LoadingBlock rows={3} label="Loading assessments" /> : null}
      {assessments.isError ? (
        <ErrorBlock
          message="We could not load your assessments."
          onRetry={() => assessments.refetch()}
        />
      ) : null}

      {assessments.data && assessments.data.results.length === 0 ? (
        <EmptyBlock
          icon={ClipboardCheck}
          title="Nothing to sit right now"
          description="When a tutor publishes an assessment for your level or class it appears here."
        />
      ) : null}

      {assessments.data && assessments.data.results.length > 0 ? (
        <>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {assessments.data.results.map((item, index) => (
              <Card
                key={item.id}
                className={cn(
                  "flex flex-col border-t-4 transition-shadow hover:shadow-md",
                  CARD_ACCENTS[index % CARD_ACCENTS.length],
                )}
              >
                <CardHeader className="gap-2">
                  <div className="flex items-start justify-between gap-2">
                    <CardTitle className="text-base">{item.title}</CardTitle>
                    <AssessmentStatusBadge status={item.window_state} />
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {item.kind_label} · {item.subject.name}
                    {item.topic ? ` · ${item.topic.title}` : ""}
                  </p>
                </CardHeader>
                <CardContent className="mt-auto space-y-3 text-sm">
                  <dl className="grid grid-cols-2 gap-2 text-xs text-muted-foreground">
                    <div>
                      <dt className="uppercase tracking-wide">Closes</dt>
                      <dd className="text-foreground">{formatDateTime(item.closes_at)}</dd>
                    </div>
                    <div>
                      <dt className="uppercase tracking-wide">Marks</dt>
                      <dd className="text-foreground tabular-nums">
                        {item.total_marks} · {item.question_count} questions
                      </dd>
                    </div>
                    <div>
                      <dt className="uppercase tracking-wide">Attempts</dt>
                      <dd className="text-foreground tabular-nums">
                        {item.my_attempts} of {item.max_attempts}
                      </dd>
                    </div>
                    <div>
                      <dt className="uppercase tracking-wide">Best score</dt>
                      <dd className="text-foreground tabular-nums">
                        {item.best_percentage === null ? "—" : `${item.best_percentage}%`}
                      </dd>
                    </div>
                  </dl>
                  <Button asChild className="w-full">
                    <Link href={`/student/assessments/${item.id}`}>
                      {item.active_attempt_id
                        ? "Resume attempt"
                        : item.can_attempt
                          ? "Open briefing"
                          : "View details"}
                    </Link>
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
          <PaginationControls
            page={assessments.data.page}
            numPages={assessments.data.num_pages}
            count={assessments.data.count}
            onPageChange={setPage}
          />
        </>
      ) : null}
    </div>
  );
}
