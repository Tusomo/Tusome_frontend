"use client";

import { AlertTriangle, CalendarClock, CalendarDays, Info, Video } from "lucide-react";
import * as React from "react";
import { toast } from "sonner";

import { ClassCard } from "@/components/classes/class-card";
import { ClassCommentsDialog } from "@/components/classes/class-comments-dialog";
import { ClassMaterialsDialog } from "@/components/classes/class-materials-dialog";
import { ClassRecordingDialog } from "@/components/classes/class-recording-dialog";
import { ConfirmDialog } from "@/components/console/confirm-dialog";
import { FilterBar } from "@/components/console/filter-bar";
import { FilterChips, FilterSearch } from "@/components/console/filter-controls";
import { PaginationControls } from "@/components/console/pagination-controls";
import { EmptyBlock, ErrorBlock, LoadingBlock } from "@/components/console/query-state";
import { StudentPageHero } from "@/components/student/student-page-hero";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { describeError } from "@/lib/api/client";
import type { ClassSummary } from "@/lib/api/types";
import { useClasses, useEnrolInClass, useJoinClass, useLeaveClass } from "@/lib/query/classes";
import { useMySubscription } from "@/lib/query/subscriptions";

const FILTERS = [
  { value: "upcoming", label: "Upcoming" },
  { value: "live", label: "Live now" },
  { value: "mine", label: "My classes" },
  { value: "all", label: "All" },
] as const;

/** Classes are aimed at one level group; this narrows the list to the student's. */
const LEVEL_FILTERS = [
  { value: "mine", label: "My level" },
  { value: "all", label: "All levels" },
] as const;

/** Classes that start within this window get the "starting soon" banner. */
const START_SOON_MS = 30 * 60 * 1000;
/** Re-render the banner countdown without refetching the class list. */
const COUNTDOWN_TICK_MS = 30_000;

export function StudentClassesView() {
  const [page, setPage] = React.useState(1);
  const [filter, setFilter] = React.useState<(typeof FILTERS)[number]["value"]>("upcoming");
  const [levelScope, setLevelScope] =
    React.useState<(typeof LEVEL_FILTERS)[number]["value"]>("mine");
  const [search, setSearch] = React.useState("");
  const [term, setTerm] = React.useState("");
  const [now, setNow] = React.useState(() => Date.now());
  const [dismissedSoonId, setDismissedSoonId] = React.useState<string | null>(null);
  // A cross-level booking is only made after the student has read the warning.
  const [confirmTarget, setConfirmTarget] = React.useState<{
    item: ClassSummary;
    action: "enrol" | "join";
  } | null>(null);

  React.useEffect(() => {
    const timer = window.setTimeout(() => {
      setTerm(search.trim());
      setPage(1);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [search]);

  React.useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), COUNTDOWN_TICK_MS);
    return () => window.clearInterval(timer);
  }, []);

  const mine = useMySubscription();
  const classes = useClasses({
    page,
    search: term || undefined,
    upcoming: filter === "upcoming" ? true : undefined,
    mine: filter === "mine" ? true : undefined,
    status: filter === "live" ? "live" : undefined,
    my_level: levelScope === "mine" ? true : undefined,
  });
  // A dedicated read so the banner still appears on the "all"/"live" filters.
  const soonClasses = useClasses({ mine: true, upcoming: true });

  const enrol = useEnrolInClass();
  const leave = useLeaveClass();
  const join = useJoinClass();

  const access = mine.data?.class_access;

  const soonest = React.useMemo(() => {
    const items = soonClasses.data?.results ?? [];
    const due = items
      .filter((item) => {
        if (!item.is_enrolled || item.status !== "scheduled") return false;
        const startsIn = Date.parse(item.starts_at) - now;
        return startsIn > 0 && startsIn <= START_SOON_MS;
      })
      .sort((a, b) => Date.parse(a.starts_at) - Date.parse(b.starts_at));
    return due[0] ?? null;
  }, [soonClasses.data, now]);

  const minutesUntilStart = soonest
    ? Math.max(0, Math.ceil((Date.parse(soonest.starts_at) - now) / 60_000))
    : 0;

  function enrolIn(item: ClassSummary, confirmLevelMismatch: boolean) {
    enrol.mutate(
      { id: item.id, confirmLevelMismatch },
      {
        onSuccess: () => toast.success("You are enrolled in this class."),
        onError: (error) =>
          toast.error(describeError(error, "Enrolment failed.")),
      },
    );
  }

  function handleEnrol(item: ClassSummary) {
    if (!item.level_match) {
      setConfirmTarget({ item, action: "enrol" });
      return;
    }
    enrolIn(item, false);
  }

  function handleLeave(item: ClassSummary) {
    leave.mutate(item.id, {
      onSuccess: () => toast.success("You left this class."),
      onError: (error) => toast.error(describeError(error, "Could not leave the class.")),
    });
  }

  function openRoom(meeting: { join_path: string | null; join_token: string | null }) {
    if (!meeting.join_path) {
      toast.error("The room is not ready yet. Press Join again in a moment.");
      return;
    }
    // The room credential is only released inside the classroom page, so the
    // single-use token never sits in the list markup.
    const target = meeting.join_token
      ? `${meeting.join_path}?token=${encodeURIComponent(meeting.join_token)}`
      : meeting.join_path;
    window.location.assign(target);
  }

  function joinClass(item: ClassSummary, confirmLevelMismatch: boolean) {
    join.mutate(
      { id: item.id, confirmLevelMismatch },
      {
        onSuccess: openRoom,
        onError: (error) => toast.error(describeError(error, "The class cannot be joined yet.")),
      },
    );
  }

  function handleJoin(item: ClassSummary) {
    if (!item.level_match) {
      setConfirmTarget({ item, action: "join" });
      return;
    }
    joinClass(item, false);
  }

  function actionsFor(item: ClassSummary) {
    if (item.status === "cancelled") {
      return <p className="text-xs text-muted-foreground">This class was cancelled.</p>;
    }

    if (item.is_enrolled) {
      return (
        <>
          <ClassMaterialsDialog classItem={item} />
          <ClassCommentsDialog classItem={item} />
          {item.status === "completed" ? <ClassRecordingDialog classItem={item} /> : null}
          {item.can_join ? (
            <Button size="sm" onClick={() => handleJoin(item)} disabled={join.isPending}>
              <Video className="size-4" aria-hidden />
              {item.status === "live" ? "Rejoin class" : "Join class"}
            </Button>
          ) : (
            <span className="text-xs text-muted-foreground">
              The join window opens 15 minutes before the class.
            </span>
          )}
          {item.status === "scheduled" ? (
            <Button
              size="sm"
              variant="ghost"
              onClick={() => handleLeave(item)}
              disabled={leave.isPending}
            >
              Leave
            </Button>
          ) : null}
        </>
      );
    }

    const blocked = item.requires_subscription && !access?.allowed;
    const ended = item.join_blocked_reason === "ended";
    const full = item.join_blocked_reason === "class_full";

    return (
      <>
        <Button
          size="sm"
          onClick={() => handleEnrol(item)}
          disabled={blocked || ended || full || enrol.isPending}
          title={blocked ? access?.message : undefined}
        >
          {ended ? "Enrolment closed" : full ? "Class full" : "Enrol"}
        </Button>
        {item.can_join ? (
          // Walk-in: the room is open, so pressing Join takes the seat too.
          <Button size="sm" onClick={() => handleJoin(item)} disabled={join.isPending}>
            <Video className="size-4" aria-hidden />
            Join now
          </Button>
        ) : null}
        {item.level_match ? null : (
          <Badge variant="outline">
            <AlertTriangle className="size-3" aria-hidden />
            Other level
          </Badge>
        )}
      </>
    );
  }

  return (
    <div className="space-y-6">
      <StudentPageHero
        eyebrow="Student"
        title="Live classes"
        description="Join live revision sessions with your tutors. Seats count against your subscription's monthly allowance."
        icon={CalendarDays}
        stats={
          classes.data
            ? [
                { label: "Sessions found", value: String(classes.data.count) },
                ...(access && access.allowed && access.remaining !== null
                  ? [{ label: "Seats left", value: String(access.remaining) }]
                  : []),
              ]
            : undefined
        }
      />

      {access && !access.allowed ? (
        <Card className="border-brand-gold/40 bg-brand-gold/10">
          <CardContent className="flex items-start gap-3 p-4 text-sm">
            <Info className="mt-0.5 size-4 shrink-0 text-brand-gold" aria-hidden />
            <div className="space-y-1">
              <p className="font-medium">Live classes are locked</p>
              <p className="text-muted-foreground">
                {access.message || "Choose your subjects to start joining live classes."}
              </p>
              <Button asChild size="sm" variant="outline">
                <a href="/student/subscription">View subscription</a>
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : null}

      {access?.allowed && soonest && dismissedSoonId !== soonest.id ? (
        <Card className="border-brand-gold/40 bg-brand-gold/10">
          <CardContent className="flex items-start gap-3 p-4 text-sm">
            <CalendarClock className="mt-0.5 size-4 shrink-0 text-brand-gold" aria-hidden />
            <div className="space-y-2">
              <p className="font-medium">Starting soon</p>
              <p className="text-muted-foreground">
                <span className="font-medium text-foreground">{soonest.title}</span>{" "}
                {minutesUntilStart <= 0
                  ? "is starting now."
                  : `starts in ${minutesUntilStart} minute${minutesUntilStart === 1 ? "" : "s"}.`}
              </p>
              <div className="flex flex-wrap items-center gap-2">
                {soonest.can_join ? (
                  <Button
                    size="sm"
                    onClick={() => handleJoin(soonest)}
                    disabled={join.isPending}
                  >
                    <Video className="size-4" aria-hidden />
                    Join class
                  </Button>
                ) : (
                  <span className="text-xs text-muted-foreground">
                    The join button appears 15 minutes before the class.
                  </span>
                )}
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => setDismissedSoonId(soonest.id)}
                >
                  Dismiss
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      ) : null}

      <FilterBar>
        <FilterSearch
          id="student-class-search"
          value={search}
          onChange={setSearch}
          placeholder="Search classes or subjects"
          label="Search classes"
        />
        <FilterChips
          label="Class filter"
          value={filter}
          options={FILTERS}
          onChange={(value) => {
            setFilter(value as (typeof FILTERS)[number]["value"]);
            setPage(1);
          }}
        />
        <FilterChips
          label="Level filter"
          value={levelScope}
          options={LEVEL_FILTERS}
          onChange={(value) => {
            setLevelScope(value as (typeof LEVEL_FILTERS)[number]["value"]);
            setPage(1);
          }}
        />
      </FilterBar>

      {classes.isPending ? <LoadingBlock rows={3} label="Loading classes" /> : null}
      {classes.isError ? (
        <ErrorBlock
          message="We could not load the class schedule."
          onRetry={() => void classes.refetch()}
        />
      ) : null}
      {mine.isError ? (
        <ErrorBlock
          message="We could not load your class allowance."
          onRetry={() => void mine.refetch()}
        />
      ) : null}

      {classes.data && classes.data.results.length === 0 ? (
        <EmptyBlock
          icon={CalendarDays}
          title="No classes scheduled"
          description={
            filter === "mine"
              ? "You have not enrolled in a class yet. Switch to Upcoming to see what is available."
              : filter === "live"
                ? "No class is live right now. Check Upcoming to see what is next."
                : "No sessions match this filter yet."
          }
        />
      ) : null}

      {classes.data && classes.data.results.length > 0 ? (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {classes.data.results.map((item) => (
              <ClassCard key={item.id} classItem={item} actions={actionsFor(item)} />
            ))}
          </div>
          <PaginationControls
            page={classes.data.page}
            numPages={classes.data.num_pages}
            count={classes.data.count}
            onPageChange={setPage}
          />
        </>
      ) : null}

      {/* The API refuses a cross-level booking until the student confirms it. */}
      <ConfirmDialog
        open={confirmTarget !== null}
        onOpenChange={(open) => {
          if (!open) setConfirmTarget(null);
        }}
        title="This class is for another level"
        description={
          confirmTarget
            ? `“${confirmTarget.item.title}” is a ${confirmTarget.item.level?.name ?? "different"} session and your profile is set to another level. You can still take a seat if you are ready for it.`
            : ""
        }
        confirmLabel={confirmTarget?.action === "join" ? "Join anyway" : "Enrol anyway"}
        pending={enrol.isPending || join.isPending}
        onConfirm={() => {
          if (!confirmTarget) return;
          const { item, action } = confirmTarget;
          setConfirmTarget(null);
          if (action === "join") {
            joinClass(item, true);
          } else {
            enrolIn(item, true);
          }
        }}
      />
    </div>
  );
}

