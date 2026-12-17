"use client";

import { ListPlus, Search } from "lucide-react";
import * as React from "react";
import { toast } from "sonner";

import { EmptyBlock, LoadingBlock } from "@/components/console/query-state";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { describeError } from "@/lib/api/client";
import type { AssessmentDetail } from "@/lib/api/types";
import { useAttachQuestion, useQuestions } from "@/lib/query/assessments";

/** Adds bank questions to a draft assessment, with per-question marks. */
export function QuestionPickerDialog({ assessment }: { assessment: AssessmentDetail }) {
  const [open, setOpen] = React.useState(false);
  const [search, setSearch] = React.useState("");
  const [marks, setMarks] = React.useState<Record<string, number>>({});

  const questions = useQuestions({
    subject: assessment.subject.id,
    search: search.trim() || undefined,
    active: true,
    page_size: 25,
  });
  const attach = useAttachQuestion();

  const attached = new Set(assessment.questions.map((row) => row.question));

  function handleAttach(questionId: string, defaultMarks: number) {
    attach.mutate(
      { assessmentId: assessment.id, question: questionId, marks: marks[questionId] ?? defaultMarks },
      {
        onSuccess: () => toast.success("Question added to the assessment."),
        onError: (error) => toast.error(describeError(error, "The question could not be added.")),
      },
    );
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          <ListPlus className="size-4" aria-hidden />
          Add questions
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Add questions from your bank</DialogTitle>
          <DialogDescription>
            Only questions from {assessment.subject.name} can be used in this assessment.
          </DialogDescription>
        </DialogHeader>

        <div className="relative">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden
          />
          <Input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search your questions"
            aria-label="Search questions"
            className="pl-9"
          />
        </div>

        {questions.isPending ? <LoadingBlock rows={3} label="Loading questions" /> : null}
        {questions.data && questions.data.results.length === 0 ? (
          <EmptyBlock
            icon={Search}
            title="No questions match"
            description="Add questions to your bank first, then attach them here."
          />
        ) : null}

        <ul className="divide-y divide-border">
          {(questions.data?.results ?? []).map((question) => (
            <li key={question.id} className="space-y-2 py-3">
              <p className="text-sm font-medium">{question.text}</p>
              <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                <span>{question.kind_label}</span>
                <span aria-hidden>·</span>
                <span>{question.default_marks} marks</span>
                {question.usage_count > 0 ? (
                  <>
                    <span aria-hidden>·</span>
                    <span>used in {question.usage_count}</span>
                  </>
                ) : null}
              </div>
              <div className="flex items-center gap-2">
                <Input
                  type="number"
                  min={1}
                  max={100}
                  value={marks[question.id] ?? question.default_marks}
                  onChange={(event) =>
                    setMarks((current) => ({
                      ...current,
                      [question.id]: Number(event.target.value),
                    }))
                  }
                  aria-label={`Marks for ${question.text}`}
                  className="h-8 w-20"
                />
                <Button
                  size="sm"
                  variant={attached.has(question.id) ? "secondary" : "default"}
                  disabled={attached.has(question.id) || attach.isPending}
                  onClick={() => handleAttach(question.id, question.default_marks)}
                >
                  {attached.has(question.id) ? "Added" : "Add"}
                </Button>
              </div>
            </li>
          ))}
        </ul>
      </DialogContent>
    </Dialog>
  );
}
