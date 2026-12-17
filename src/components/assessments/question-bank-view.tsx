"use client";

import { BookMarked, Trash2 } from "lucide-react";
import * as React from "react";
import { toast } from "sonner";

import { QuestionFormDialog } from "@/components/assessments/question-form-dialog";
import { QuestionStructureDialog } from "@/components/assessments/question-structure-dialog";
import { ConfirmDialog } from "@/components/console/confirm-dialog";
import { DataTable, type Column } from "@/components/console/data-table";
import { FilterBar } from "@/components/console/filter-bar";
import { FilterChips, FilterSearch } from "@/components/console/filter-controls";
import { PageHeader } from "@/components/console/page-header";
import { PaginationControls } from "@/components/console/pagination-controls";
import { EmptyBlock, ErrorBlock, LoadingBlock } from "@/components/console/query-state";
import { Button } from "@/components/ui/button";
import { describeError } from "@/lib/api/client";
import type { QuestionSummary } from "@/lib/api/types";
import { useDeleteQuestion, useQuestions } from "@/lib/query/assessments";

const KIND_FILTERS = [
  { value: "", label: "All types" },
  { value: "multiple_choice", label: "Multiple choice" },
  { value: "true_false", label: "True / false" },
  { value: "short_answer", label: "Short answer" },
  { value: "essay", label: "Essay" },
] as const;

export function QuestionBankView() {
  const [page, setPage] = React.useState(1);
  const [kind, setKind] = React.useState<(typeof KIND_FILTERS)[number]["value"]>("");
  const [search, setSearch] = React.useState("");
  const [term, setTerm] = React.useState("");

  React.useEffect(() => {
    const timer = window.setTimeout(() => {
      setTerm(search.trim());
      setPage(1);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [search]);

  const questions = useQuestions({
    page,
    kind: kind || undefined,
    search: term || undefined,
  });
  const remove = useDeleteQuestion();

  const columns: Column<QuestionSummary>[] = [
    {
      key: "text",
      header: "Question",
      cell: (row) => (
        <div className="space-y-1">
          <p className="line-clamp-2 max-w-xl text-sm font-medium">{row.text}</p>
          <p className="text-xs text-muted-foreground">
            {row.subject.name}
            {row.topic ? ` · ${row.topic.title}` : ""}
          </p>
        </div>
      ),
    },
    {
      key: "kind",
      header: "Type",
      cell: (row) => <span className="text-sm">{row.kind_label}</span>,
    },
    {
      key: "difficulty",
      header: "Level",
      cell: (row) => <span className="text-sm">{row.difficulty_label}</span>,
    },
    {
      key: "marks",
      header: "Marks",
      cell: (row) => (
        <span className="text-sm tabular-nums">
          {row.total_marks}
          {row.parts_count > 0 ? ` · ${row.parts_count} parts` : ""}
        </span>
      ),
    },
    {
      key: "used",
      header: "Used in",
      cell: (row) => <span className="text-sm tabular-nums">{row.usage_count}</span>,
    },
    {
      key: "actions",
      header: "",
      cell: (row) => (
        <div className="flex items-center justify-end gap-1">
          <QuestionStructureDialog questionId={row.id} questionText={row.text} />
          <ConfirmDialog
            trigger={
              <Button variant="ghost" size="sm" aria-label={`Delete question: ${row.text}`}>
                <Trash2 className="size-4" aria-hidden />
              </Button>
            }
            title="Delete this question?"
            description="Questions already used in published assessments or submitted attempts cannot be deleted."
            confirmLabel="Delete"
            destructive
            pending={remove.isPending}
            onConfirm={() =>
              remove.mutate(row.id, {
                onSuccess: () => toast.success("Question deleted."),
                onError: (error) => toast.error(describeError(error, "The question was kept.")),
              })
            }
          />
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Tutor"
        title="Question bank"
        description="Reusable questions for your subjects. Attach them to any draft assessment."
        actions={<QuestionFormDialog />}
      />

      <FilterBar>
        <FilterSearch
          id="question-search"
          value={search}
          onChange={setSearch}
          placeholder="Search your questions"
          label="Search questions"
        />
        <FilterChips
          label="Type"
          value={kind}
          options={KIND_FILTERS}
          onChange={(value) => {
            setKind(value as (typeof KIND_FILTERS)[number]["value"]);
            setPage(1);
          }}
        />
      </FilterBar>

      {questions.isPending ? <LoadingBlock rows={4} label="Loading questions" /> : null}
      {questions.isError ? (
        <ErrorBlock
          message="We could not load your questions."
          onRetry={() => questions.refetch()}
        />
      ) : null}

      {questions.data && questions.data.results.length === 0 ? (
        <EmptyBlock
          icon={BookMarked}
          title="Your bank is empty"
          description="Add a first question — multiple choice, true/false, short answer or essay."
        />
      ) : null}

      {questions.data && questions.data.results.length > 0 ? (
        <>
          <DataTable
            columns={columns}
            rows={questions.data.results}
            getRowKey={(row) => row.id}
            caption="Question bank"
          />
          <PaginationControls
            page={questions.data.page}
            numPages={questions.data.num_pages}
            count={questions.data.count}
            onPageChange={setPage}
          />
        </>
      ) : null}
    </div>
  );
}
