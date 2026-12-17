"use client";

import { Eye, Info, LibraryBig, Lock } from "lucide-react";
import * as React from "react";

import { FilterBar } from "@/components/console/filter-bar";
import { ClearFilters, FilterSearch, FilterSelect } from "@/components/console/filter-controls";
import { PaginationControls } from "@/components/console/pagination-controls";
import { EmptyBlock, ErrorBlock, LoadingBlock } from "@/components/console/query-state";
import { ResourceCard } from "@/components/console/resource-card";
import { ResourcePreview } from "@/components/console/resource-preview";
import { StudentPageHero } from "@/components/student/student-page-hero";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useLevels, useSubjects, useTopics } from "@/lib/query/academics";
import { useResources } from "@/lib/query/resources";
import { RESOURCE_TYPES } from "@/lib/validation/console";

export function BrowseResourcesView({ initialSearch = "" }: { initialSearch?: string }) {
  const [subjectId, setSubjectId] = React.useState("all");
  const [topicId, setTopicId] = React.useState("all");
  const [levelId, setLevelId] = React.useState("all");
  const [contentType, setContentType] = React.useState("all");
  const [search, setSearch] = React.useState(initialSearch);
  const [page, setPage] = React.useState(1);

  const subjects = useSubjects({ page_size: 100, is_active: true });
  const levels = useLevels();
  const topics = useTopics({
    subject: subjectId === "all" ? undefined : subjectId,
    page_size: 100,
    is_active: true,
  });
  const resources = useResources({
    subject: subjectId === "all" ? undefined : subjectId,
    topic: topicId === "all" ? undefined : topicId,
    level: levelId === "all" ? undefined : levelId,
    content_type: contentType === "all" ? undefined : contentType,
    search,
    page,
    page_size: 9,
    ordering: "-published_at",
  });

  const rows = resources.data?.results ?? [];
  const lockedRow = rows.find((resource) => !resource.can_download);
  const hasFilters =
    subjectId !== "all" ||
    topicId !== "all" ||
    levelId !== "all" ||
    contentType !== "all" ||
    search.trim() !== "";
  const subjectOptions = [
    { value: "all", label: "All subjects" },
    ...(subjects.data?.results ?? []).map((subject) => ({
      value: subject.id,
      label: subject.name,
    })),
  ];
  const levelOptions = [
    { value: "all", label: "All class levels" },
    ...(levels.data ?? []).map((level) => ({ value: level.id, label: level.name })),
  ];
  const topicOptions = [
    { value: "all", label: "All topics" },
    ...(topics.data?.results ?? []).map((topic) => ({
      value: topic.id,
      label: topic.title,
    })),
  ];

  return (
    <div className="space-y-4">
      <StudentPageHero
        eyebrow="Student"
        title="Browse resources"
        description="Only published, moderated resources appear here. Filter by subject, topic or format to find the right notes in seconds."
        icon={LibraryBig}
        stats={
          resources.data
            ? [
                { label: "Resources matching", value: String(resources.data.count) },
                { label: "Subjects", value: String(subjectOptions.length - 1) },
              ]
            : undefined
        }
      />

      {lockedRow ? (
        <Card className="border-brand-gold/40 bg-brand-gold/10">
          <CardContent className="flex items-start gap-3 p-4 text-sm">
            <Info className="mt-0.5 size-4 shrink-0 text-brand-gold" aria-hidden />
            <div className="space-y-1">
              <p className="font-medium">Your subscription unlocks these resources</p>
              <p className="text-muted-foreground">
                {lockedRow.download_block_reason ||
                  "An active subscription is required to read these resources."}
              </p>
              <Button asChild size="sm" variant="outline">
                <a href="/student/subscription">View plans</a>
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : null}

      <FilterBar>
        <FilterSearch
          id="browse-search"
          placeholder="Title or topic"
          value={search}
          onChange={(value) => {
            setSearch(value);
            setPage(1);
          }}
          className="sm:mr-auto sm:w-72"
        />
        <FilterSelect
          id="browse-type"
          label="Filter by type"
          value={contentType}
          options={[{ value: "all", label: "All types" }, ...RESOURCE_TYPES]}
          onValueChange={(value) => {
            setContentType(value);
            setPage(1);
          }}
        />
        <FilterSelect
          id="browse-level"
          label="Filter by class level"
          value={levelId}
          options={levelOptions}
          onValueChange={(value) => {
            setLevelId(value);
            setPage(1);
          }}
        />
        <FilterSelect
          id="browse-subject"
          label="Filter by subject"
          value={subjectId}
          options={subjectOptions}
          onValueChange={(value) => {
            setSubjectId(value);
            setTopicId("all");
            setPage(1);
          }}
        />
        {subjectId === "all" ? null : (
          <FilterSelect
            id="browse-topic"
            label="Filter by topic"
            value={topicId}
            options={topicOptions}
            onValueChange={(value) => {
              setTopicId(value);
              setPage(1);
            }}
          />
        )}
        {hasFilters ? (
          <ClearFilters
            onClear={() => {
              setSubjectId("all");
              setTopicId("all");
              setLevelId("all");
              setContentType("all");
              setSearch("");
              setPage(1);
            }}
          />
        ) : null}
      </FilterBar>

      {resources.isPending ? <LoadingBlock rows={4} label="Loading resources" /> : null}

      {resources.isError ? (
        <ErrorBlock
          message="Resources could not be loaded."
          onRetry={() => resources.refetch()}
        />
      ) : null}

      {!resources.isPending && !resources.isError && rows.length === 0 ? (
        <EmptyBlock
          icon={LibraryBig}
          title="No resources match"
          description="Try a different subject, topic or search term. New material appears as soon as tutors publish it."
        />
      ) : null}

      {rows.length > 0 ? (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {rows.map((resource) => (
            <li key={resource.id}>
              <ResourceCard
                resource={resource}
                actions={
                  resource.can_download ? (
                    <ResourcePreview
                      resourceId={resource.id}
                      trigger={
                        <Button size="sm">
                          <Eye className="size-4" aria-hidden />
                          Preview
                        </Button>
                      }
                    />
                  ) : (
                    <Button asChild size="sm" variant="outline">
                      <a href="/student/subscription">
                        <Lock className="size-4" aria-hidden />
                        Subscribe to read
                      </a>
                    </Button>
                  )
                }
              />
            </li>
          ))}
        </ul>
      ) : null}

      {resources.data ? (
        <PaginationControls
          page={resources.data.page}
          numPages={resources.data.num_pages}
          count={resources.data.count}
          disabled={resources.isFetching}
          onPageChange={setPage}
        />
      ) : null}
    </div>
  );
}

