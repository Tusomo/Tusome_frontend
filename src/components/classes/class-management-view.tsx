"use client";

import { ArrowRight, CalendarDays, Layers } from "lucide-react";
import * as React from "react";

import { AttendanceDialog } from "@/components/classes/attendance-dialog";
import { CancelClassDialog } from "@/components/classes/cancel-class-dialog";
import { ClassCard } from "@/components/classes/class-card";
import { ClassEditButton } from "@/components/classes/class-edit-button";
import { ClassFormDialog } from "@/components/classes/class-form-dialog";
import { ClassMaterialsDialog } from "@/components/classes/class-materials-dialog";
import { ClassRecordingDialog } from "@/components/classes/class-recording-dialog";
import { MeetingRoomDialog } from "@/components/classes/meeting-room-dialog";
import {
  ZoomHostsCard,
  type ZoomConnectOutcome,
} from "@/components/classes/zoom-hosts-card";
import { FilterBar } from "@/components/console/filter-bar";
import { FilterChips, FilterSearch } from "@/components/console/filter-controls";
import { PageHeader } from "@/components/console/page-header";
import { PaginationControls } from "@/components/console/pagination-controls";
import { EmptyBlock, ErrorBlock, LoadingBlock } from "@/components/console/query-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { ClassSummary } from "@/lib/api/types";
import { useLevels } from "@/lib/query/academics";
import { useClasses } from "@/lib/query/classes";

const STATUS_OPTIONS = [
  { value: "upcoming", label: "Upcoming" },
  { value: "live", label: "Live now" },
  { value: "all", label: "All" },
  { value: "cancelled", label: "Cancelled" },
] as const;

type StatusValue = (typeof STATUS_OPTIONS)[number]["value"];

const LAYOUT_OPTIONS = [
  { value: "grouped", label: "By level" },
  { value: "list", label: "List" },
] as const;

type LayoutValue = (typeof LAYOUT_OPTIONS)[number]["value"];

/** The API's sentinel for the classes that are open to every level group. */
const OPEN_TO_ALL = "none";

/** Upcoming classes shown per level section before the "see all" link. */
const LEVEL_PAGE_SIZE = 4;

type Scope = "admin" | "tutor";

/** Class-list filters shared by the flat list and the level sections. */
type Filters = {
  search?: string;
  mine?: boolean;
  upcoming?: boolean;
  status?: string;
  level?: string;
};

/** Row actions shared by every rendering of a class. */
function classActions(item: ClassSummary) {
  return (
    <>
      <ClassMaterialsDialog classItem={item} />
      {item.status === "scheduled" ? (
        <>
          <ClassEditButton classId={item.id} />
          <CancelClassDialog classItem={item} />
        </>
      ) : null}
      {item.status !== "cancelled" ? (
        <>
          <MeetingRoomDialog classItem={item} />
          <AttendanceDialog classItem={item} />
        </>
      ) : null}
      {item.status === "completed" ? <ClassRecordingDialog classItem={item} isHost /> : null}
    </>
  );
}

function ClassGrid({ classes, isTutor }: { classes: ClassSummary[]; isTutor: boolean }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {classes.map((item) => (
        <ClassCard
          key={item.id}
          classItem={item}
          showTutor={!isTutor}
          actions={classActions(item)}
        />
      ))}
    </div>
  );
}

function emptyCopy(status: StatusValue): { title: string; description: string } {
  if (status === "live") {
    return {
      title: "No class is live right now",
      description: "A room appears here while a session is in progress.",
    };
  }
  if (status === "upcoming") {
    return {
      title: "No classes here yet",
      description: "Schedule a session so students can enrol.",
    };
  }
  return { title: "No classes here yet", description: "Nothing matches this filter." };
}

/* ------------------------------------------------------------------ flat list */

function FlatClassList({
  page,
  onPageChange,
  filters,
  isTutor,
  status,
}: {
  page: number;
  onPageChange: (page: number) => void;
  filters: Filters;
  isTutor: boolean;
  status: StatusValue;
}) {
  const { data, isPending, isError, refetch } = useClasses({ page, ...filters });

  if (isPending) return <LoadingBlock rows={3} label="Loading classes" />;
  if (isError) {
    return <ErrorBlock message="We could not load the classes." onRetry={() => refetch()} />;
  }
  if (!data || data.results.length === 0) {
    const copy = emptyCopy(status);
    return <EmptyBlock icon={CalendarDays} title={copy.title} description={copy.description} />;
  }

  return (
    <div className="space-y-4">
      <ClassGrid classes={data.results} isTutor={isTutor} />
      <PaginationControls
        page={data.page}
        numPages={data.num_pages}
        count={data.count}
        onPageChange={onPageChange}
      />
    </div>
  );
}

/* ------------------------------------------------------------ level sections */

/**
 * One level group of the schedule.
 *
 * Rows come from the class API's `level` filter — one request per section, so
 * each can be capped and linked on its own — while the *order* of the sections
 * comes from `Level.order`, never from the name, where "S3" sorts before "S4".
 */
function LevelSection({
  level,
  label,
  description,
  isTutor,
  onOpenLevel,
}: {
  level: string;
  label: string;
  description: string;
  isTutor: boolean;
  onOpenLevel: (level: string) => void;
}) {
  const { data, isPending, isError, refetch } = useClasses({
    upcoming: true,
    mine: isTutor ? true : undefined,
    level,
    page_size: LEVEL_PAGE_SIZE,
  });

  const empty = Boolean(data && data.results.length === 0);

  return (
    <section aria-label={`${label} classes`} className="space-y-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-border pb-2">
        <h2 className="flex items-center gap-2 font-heading text-base font-semibold">
          {label}
          {data ? (
            <Badge variant="secondary" className="tabular-nums">
              {data.count}
            </Badge>
          ) : null}
        </h2>
        {empty ? <span className="text-xs text-muted-foreground">Nothing scheduled</span> : null}
        {data && data.count > LEVEL_PAGE_SIZE ? (
          <Button variant="ghost" size="sm" onClick={() => onOpenLevel(level)}>
            See all {data.count}
            <ArrowRight className="size-3.5" aria-hidden />
          </Button>
        ) : null}
      </div>

      {description && !empty ? (
        <p className="text-xs text-muted-foreground">{description}</p>
      ) : null}
      {isPending ? <LoadingBlock rows={1} label={`Loading ${label} classes`} /> : null}
      {isError ? (
        <ErrorBlock
          message={`We could not load the ${label} classes.`}
          onRetry={() => refetch()}
        />
      ) : null}
      {data && !empty ? <ClassGrid classes={data.results} isTutor={isTutor} /> : null}
    </section>
  );
}

/* ------------------------------------------------------------------- screen */

/** Shared schedule management for administrators and tutors. */
export function ClassManagementView({
  scope,
  zoomOutcome = null,
}: {
  scope: Scope;
  zoomOutcome?: ZoomConnectOutcome;
}) {
  const isTutor = scope === "tutor";
  const [page, setPage] = React.useState(1);
  const [status, setStatus] = React.useState<StatusValue>("upcoming");
  const [layout, setLayout] = React.useState<LayoutValue>("grouped");
  const [level, setLevel] = React.useState("");
  const [search, setSearch] = React.useState("");
  const [term, setTerm] = React.useState("");

  React.useEffect(() => {
    const timer = window.setTimeout(() => {
      setTerm(search.trim());
      setPage(1);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [search]);

  // One levels read powers both the level chips and the grouped schedule.
  // `is_active: undefined` overrides the hook's default so a retired level group
  // still gets a section: a class scheduled on it must not vanish from the list.
  const levels = useLevels({ is_active: undefined });
  const orderedLevels = React.useMemo(
    () => [...(levels.data ?? [])].sort((a, b) => b.order - a.order),
    [levels.data],
  );
  const levelOptions = React.useMemo(
    () => [
      { value: "", label: "All levels" },
      ...orderedLevels.map((item) => ({ value: item.id, label: item.name })),
      { value: OPEN_TO_ALL, label: "Open to all" },
    ],
    [orderedLevels],
  );

  /** "See all" inside a section: open that level in the flat, paginated list. */
  const openLevel = React.useCallback((next: string) => {
    setLevel(next);
    setLayout("list");
    setPage(1);
  }, []);

  // Grouping reads the whole upcoming schedule. A status chip, a search term or
  // an explicit level is a targeted lookup, so it stays one paginated list and
  // the layout toggle hides rather than pretending to group a filtered page.
  const canGroup = status === "upcoming" && term === "" && level === "";
  const grouped = layout === "grouped" && canGroup;

  const filters: Filters = {
    search: term || undefined,
    mine: isTutor ? true : undefined,
    upcoming: status === "upcoming" ? true : undefined,
    status: status === "live" || status === "cancelled" ? status : undefined,
    level: level || undefined,
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={isTutor ? "Tutor" : "Admin"}
        title="Live classes"
        description={
          isTutor
            ? "Schedule sessions, share joining instructions and record attendance."
            : "Every scheduled session across the platform, grouped by level with roster and attendance controls."
        }
        actions={<ClassFormDialog allowTutorSelection={!isTutor} />}
      />

      {isTutor ? null : <ZoomHostsCard outcome={zoomOutcome} />}

      <FilterBar>
        <FilterSearch
          id="class-search"
          value={search}
          onChange={setSearch}
          placeholder="Search title, subject or tutor"
          label="Search classes"
        />
        <FilterChips
          label="Class status"
          value={status}
          options={STATUS_OPTIONS}
          onChange={(value) => {
            setStatus(value as StatusValue);
            setPage(1);
          }}
        />
        {canGroup ? (
          <FilterChips
            label="Schedule layout"
            value={layout}
            options={LAYOUT_OPTIONS}
            onChange={(value) => {
              setLayout(value as LayoutValue);
              setPage(1);
            }}
          />
        ) : null}
        {grouped ? null : (
          <FilterChips
            label="Class level"
            value={level}
            options={levelOptions}
            onChange={(value) => {
              setLevel(value);
              setPage(1);
            }}
          />
        )}
      </FilterBar>

      {grouped ? (
        <div className="space-y-6">
          {levels.isPending ? (
            <LoadingBlock rows={3} label="Loading the schedule" />
          ) : null}
          {levels.isError ? (
            <ErrorBlock
              message="We could not load the class levels."
              onRetry={() => levels.refetch()}
            />
          ) : null}
          {levels.data && orderedLevels.length === 0 ? (
            <EmptyBlock
              icon={Layers}
              title="No level groups yet"
              description="Create a level group before scheduling classes."
            />
          ) : null}
          {orderedLevels.map((item) => (
            <LevelSection
              key={item.id}
              level={item.id}
              label={item.name}
              description={item.description}
              isTutor={isTutor}
              onOpenLevel={openLevel}
            />
          ))}
          {orderedLevels.length > 0 ? (
            <LevelSection
              level={OPEN_TO_ALL}
              label="Open to all levels"
              description="Sessions that are not tied to one level group."
              isTutor={isTutor}
              onOpenLevel={openLevel}
            />
          ) : null}
        </div>
      ) : (
        <FlatClassList
          page={page}
          onPageChange={setPage}
          filters={filters}
          isTutor={isTutor}
          status={status}
        />
      )}
    </div>
  );
}
