"use client";

import { CalendarDays, Settings } from "lucide-react";
import Link from "next/link";
import * as React from "react";

import { FilterBar } from "@/components/console/filter-bar";
import { FilterChips, FilterSearch } from "@/components/console/filter-controls";
import { PageHeader } from "@/components/console/page-header";
import { PaginationControls } from "@/components/console/pagination-controls";
import { EmptyBlock, ErrorBlock, LoadingBlock } from "@/components/console/query-state";
import { TimetableCreateDialog } from "@/components/timetables/timetable-dialogs";
import { TimetableStatusBadge } from "@/components/timetables/timetable-status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatDate } from "@/lib/format";
import { useTimetables } from "@/lib/query/timetables";

const STATUS_OPTIONS = [
  { value: "all", label: "All" },
  { value: "draft", label: "Draft" },
  { value: "published", label: "Published" },
  { value: "archived", label: "Archived" },
] as const;

type StatusFilter = (typeof STATUS_OPTIONS)[number]["value"];

/** Every weekly timetable, newest first, with a way into the builder. */
export function TimetablesView() {
  const [page, setPage] = React.useState(1);
  const [status, setStatus] = React.useState<StatusFilter>("all");
  const [search, setSearch] = React.useState("");
  const [term, setTerm] = React.useState("");

  React.useEffect(() => {
    const timer = window.setTimeout(() => {
      setTerm(search.trim());
      setPage(1);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [search]);

  const { data, isPending, isError, refetch } = useTimetables({
    page,
    search: term || undefined,
    status: status === "all" ? undefined : status,
  });

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Admin"
        title="Timetables"
        description="Build the weekly grid for a term, validate it, then publish it so students and tutors see their lessons."
        actions={
          <>
            <Button asChild variant="outline">
              <Link href="/admin/timetables/settings">
                <Settings className="size-4" aria-hidden />
                Configuration
              </Link>
            </Button>
            <TimetableCreateDialog />
          </>
        }
      />

      <FilterBar>
        <FilterSearch
          id="timetable-search"
          value={search}
          onChange={setSearch}
          placeholder="Search the timetable label"
          label="Search timetables"
        />
        <FilterChips
          label="Status"
          value={status}
          options={STATUS_OPTIONS}
          onChange={(value) => {
            setStatus(value as StatusFilter);
            setPage(1);
          }}
        />
      </FilterBar>

      {isPending ? <LoadingBlock rows={3} label="Loading timetables" /> : null}
      {isError ? (
        <ErrorBlock message="We could not load the timetables." onRetry={() => refetch()} />
      ) : null}

      {data && data.results.length === 0 ? (
        <EmptyBlock
          icon={CalendarDays}
          title="No timetables yet"
          description="Create one for a term, add the lessons, then publish it. Drafts stay private until you do."
          action={
            <Button asChild variant="outline" size="sm">
              <Link href="/admin/timetables/settings">Set up terms and periods</Link>
            </Button>
          }
        />
      ) : null}

      {data && data.results.length > 0 ? (
        <>
          <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {data.results.map((timetable) => (
              <li key={timetable.id}>
                <article className="flex h-full flex-col gap-4 rounded-2xl bg-card p-5 ring-1 ring-foreground/10">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 space-y-1">
                      <h2 className="truncate font-heading text-base font-semibold">
                        {timetable.display_name}
                      </h2>
                      <p className="text-xs text-muted-foreground">
                        {timetable.term.name} · {formatDate(timetable.term.start_date)} –{" "}
                        {formatDate(timetable.term.end_date)}
                      </p>
                    </div>
                    <TimetableStatusBadge status={timetable.status} />
                  </div>

                  <dl className="grid grid-cols-2 gap-3 text-sm">
                    <div className="space-y-0.5">
                      <dt className="text-xs text-muted-foreground">Lessons</dt>
                      <dd className="font-medium tabular-nums">{timetable.entries_count}</dd>
                    </div>
                    <div className="space-y-0.5">
                      <dt className="text-xs text-muted-foreground">Version</dt>
                      <dd className="font-medium tabular-nums">{timetable.version}</dd>
                    </div>
                    <div className="space-y-0.5">
                      <dt className="text-xs text-muted-foreground">Updated</dt>
                      <dd className="font-medium">{formatDate(timetable.updated_at)}</dd>
                    </div>
                    <div className="space-y-0.5">
                      <dt className="text-xs text-muted-foreground">Published</dt>
                      <dd className="font-medium">
                        {timetable.published_at ? formatDate(timetable.published_at) : "Not yet"}
                      </dd>
                    </div>
                  </dl>

                  {timetable.status === "published" ? (
                    <Badge variant="outline" className="w-fit">
                      Visible to students and tutors
                    </Badge>
                  ) : null}

                  <div className="mt-auto flex items-center justify-end">
                    <Button asChild variant="outline" size="sm">
                      <Link href={`/admin/timetables/${timetable.id}`}>Open builder</Link>
                    </Button>
                  </div>
                </article>
              </li>
            ))}
          </ul>
          <PaginationControls
            page={data.page}
            numPages={data.num_pages}
            count={data.count}
            onPageChange={setPage}
          />
        </>
      ) : null}
    </div>
  );
}
