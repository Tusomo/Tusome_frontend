"use client";

import { BookOpen, Layers, Lock, Trash2 } from "lucide-react";
import * as React from "react";
import { toast } from "sonner";

import { TopicDialog } from "@/components/academics/topic-dialog";
import { ConfirmDialog } from "@/components/console/confirm-dialog";
import { FilterBar } from "@/components/console/filter-bar";
import { FilterChips, FilterSearch } from "@/components/console/filter-controls";
import { PageHeader } from "@/components/console/page-header";
import { PaginationControls } from "@/components/console/pagination-controls";
import { EmptyBlock, ErrorBlock, LoadingBlock } from "@/components/console/query-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { describeError } from "@/lib/api/client";
import type { Topic } from "@/lib/api/types";
import { useAssignments, useDeleteTopic, useTopics } from "@/lib/query/academics";

/**
 * A tutor's topic authoring desk.
 *
 * Topics label every resource and class, so a tutor needs to keep their own
 * subjects current without asking an administrator. The list is scoped to the
 * subjects they are assigned to (the API's `subject` filter), and each row says
 * whether the caller may change it: a curriculum topic written by an
 * administrator stays read-only here rather than failing on save.
 */
export function TutorTopicsView() {
  const assignments = useAssignments();
  const [subject, setSubject] = React.useState("");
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

  const subjects = React.useMemo(
    () => (assignments.data ?? []).filter((row) => row.is_active),
    [assignments.data],
  );
  const activeSubject = subject || subjects[0]?.subject.id || "";
  const activeName = subjects.find((row) => row.subject.id === activeSubject)?.subject.name ?? "";
  const topics = useTopics({
    subject: activeSubject || undefined,
    search: term || undefined,
    page,
    page_size: 20,
  });
  const remove = useDeleteTopic();

  function handleDelete(topic: Topic) {
    remove.mutate(topic.id, {
      onSuccess: () => toast.success(`“${topic.title}” deleted.`),
      onError: (error) => toast.error(describeError(error, "The topic could not be deleted.")),
    });
  }

  const rows = topics.data?.results ?? [];
  const canAuthor = Boolean(activeSubject);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Tutor"
        title="Topics"
        description="Keep the topic list of your subjects current so resources and classes are filed in the right place. You can change the topics you added; an administrator's curriculum topics are read-only here."
        actions={
          canAuthor ? <TopicDialog subjectId={activeSubject} subjectName={activeName} /> : undefined
        }
      />

      {assignments.isPending ? <LoadingBlock rows={2} label="Loading your subjects" /> : null}
      {assignments.isError ? (
        <ErrorBlock
          message="We could not load the subjects you teach."
          onRetry={() => assignments.refetch()}
        />
      ) : null}

      {assignments.data && subjects.length === 0 ? (
        <EmptyBlock
          icon={Layers}
          title="No subjects assigned yet"
          description="An administrator assigns you to a subject before you can author its topics."
        />
      ) : null}

      {subjects.length > 0 ? (
        <FilterBar>
          <FilterSearch
            id="topic-search"
            value={search}
            onChange={setSearch}
            placeholder="Search topics"
            label="Search topics"
          />
          <FilterChips
            label="Subject"
            value={activeSubject}
            options={subjects.map((row) => ({
              value: row.subject.id,
              label: row.subject.name,
            }))}
            onChange={(value) => {
              setSubject(value);
              setPage(1);
            }}
          />
        </FilterBar>
      ) : null}

      {topics.isPending && canAuthor ? <LoadingBlock rows={3} label="Loading topics" /> : null}
      {topics.isError ? (
        <ErrorBlock message="We could not load the topics." onRetry={() => topics.refetch()} />
      ) : null}

      {topics.data && rows.length === 0 ? (
        <EmptyBlock
          icon={BookOpen}
          title={term ? "No topics match that search" : "No topics in this subject yet"}
          description={
            term
              ? "Try a different word, or clear the search."
              : "Add the first topic so resources and classes have somewhere to go."
          }
        />
      ) : null}

      {rows.length > 0 && topics.data ? (
        <>
          <ul className="divide-y divide-border rounded-lg border border-border">
            {rows.map((topic) => (
              <li
                key={topic.id}
                className="flex flex-col gap-3 p-3 sm:flex-row sm:items-start sm:justify-between"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-medium">{topic.title}</p>
                    <Badge variant="outline">#{topic.order}</Badge>
                    {topic.is_active ? null : <Badge variant="secondary">Hidden</Badge>}
                    <Badge variant="secondary" className="tabular-nums">
                      {topic.resources_count}{" "}
                      {topic.resources_count === 1 ? "resource" : "resources"}
                    </Badge>
                  </div>
                  {topic.description ? (
                    <p className="line-clamp-2 text-sm text-muted-foreground">
                      {topic.description}
                    </p>
                  ) : null}
                  {topic.can_edit ? null : (
                    <p className="flex items-center gap-1 text-xs text-muted-foreground">
                      <Lock className="size-3" aria-hidden />
                      Added by an administrator — read-only here.
                    </p>
                  )}
                </div>
                {topic.can_edit ? (
                  <div className="flex shrink-0 flex-wrap items-center gap-2">
                    <TopicDialog subjectId={activeSubject} subjectName={activeName} topic={topic} />
                    <ConfirmDialog
                      trigger={
                        <Button variant="ghost" size="sm" className="text-destructive">
                          <Trash2 className="size-4" aria-hidden />
                          Delete
                        </Button>
                      }
                      title={`Delete “${topic.title}”?`}
                      description="The topic leaves this subject. A topic that still has resources attached cannot be deleted until they are moved or removed."
                      confirmLabel="Delete topic"
                      destructive
                      pending={remove.isPending}
                      onConfirm={() => handleDelete(topic)}
                    />
                  </div>
                ) : null}
              </li>
            ))}
          </ul>
          <PaginationControls
            page={topics.data.page}
            numPages={topics.data.num_pages}
            count={topics.data.count}
            onPageChange={setPage}
          />
        </>
      ) : null}
    </div>
  );
}
