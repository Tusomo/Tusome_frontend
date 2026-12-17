"use client";

import { FileText } from "lucide-react";
import * as React from "react";

import { FilterBar } from "@/components/console/filter-bar";
import { FilterSearch } from "@/components/console/filter-controls";
import { PaginationControls } from "@/components/console/pagination-controls";
import { EmptyBlock, ErrorBlock, LoadingBlock } from "@/components/console/query-state";
import { PastPaperPreviewButton } from "@/components/pdf/pdf-file-preview";
import { StudentPageHero } from "@/components/student/student-page-hero";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { usePastPapers } from "@/lib/query/assessments";
import { cn } from "@/lib/utils";

const CARD_ACCENTS = [
  "border-t-sr-purple",
  "border-t-sr-green",
  "border-t-sr-orange",
  "border-t-sr-pink",
  "border-t-primary",
] as const;


export function StudentPastPapersView() {
  const [page, setPage] = React.useState(1);
  const [search, setSearch] = React.useState("");
  const [term, setTerm] = React.useState("");

  React.useEffect(() => {
    const timer = window.setTimeout(() => {
      setTerm(search.trim());
      setPage(1);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [search]);

  const papers = usePastPapers({ page, search: term || undefined });

  return (
    <div className="space-y-6">
      <StudentPageHero
        eyebrow="Student"
        title="Past papers"
        description="Real examination papers, organised by subject and year — read them on screen whenever you practise."
        icon={FileText}
        stats={
          papers.data ? [{ label: "Papers available", value: String(papers.data.count) }] : undefined
        }
      />

      <FilterBar>
        <FilterSearch
          id="student-paper-search"
          value={search}
          onChange={setSearch}
          placeholder="Search by examination or subject"
          label="Search past papers"
        />
      </FilterBar>

      {papers.isPending ? <LoadingBlock rows={3} label="Loading past papers" /> : null}
      {papers.isError ? (
        <ErrorBlock message="We could not load past papers." onRetry={() => papers.refetch()} />
      ) : null}

      {papers.data && papers.data.results.length === 0 ? (
        <EmptyBlock
          icon={FileText}
          title="No papers yet"
          description="Published past papers will appear here."
        />
      ) : null}

      {papers.data && papers.data.results.length > 0 ? (
        <>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {papers.data.results.map((paper, index) => (
              <Card
                key={paper.id}
                className={cn(
                  "flex flex-col border-t-4 transition-shadow hover:shadow-md",
                  CARD_ACCENTS[index % CARD_ACCENTS.length],
                )}
              >
                <CardHeader className="gap-1">
                  <CardTitle className="text-base">{paper.exam_title}</CardTitle>
                  <p className="text-xs text-muted-foreground">
                    {paper.year}
                    {paper.paper_label ? ` · ${paper.paper_label}` : ""} · {paper.subject.name}
                  </p>
                </CardHeader>
                <CardContent className="mt-auto space-y-3">
                  {paper.description ? (
                    <p className="line-clamp-3 text-sm text-muted-foreground">
                      {paper.description}
                    </p>
                  ) : null}
                  <PastPaperPreviewButton
                    paperId={paper.id}
                    title={paper.exam_title}
                    description={`${paper.year}${paper.paper_label ? ` · ${paper.paper_label}` : ""} · ${paper.subject.name}`}
                    hasFiles={paper.files_count > 0}
                    className="w-full"
                  />
                </CardContent>
              </Card>
            ))}
          </div>
          <PaginationControls
            page={papers.data.page}
            numPages={papers.data.num_pages}
            count={papers.data.count}
            onPageChange={setPage}
          />
        </>
      ) : null}
    </div>
  );
}
