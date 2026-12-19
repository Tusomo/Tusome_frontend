import { LibraryBig, UserCog } from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";

type DashboardHeroProps = {
  firstName: string;
  initials: string;
  /** Time-aware greeting computed on the server so hydration stays stable. */
  greeting: string;
  levelLabel: string | null;
  subjects: { id: string; name: string }[];
  /** One honest sentence about what the student can open right now. */
  summary: string;
};

/**
 * Clean W3Schools Pathfinder–inspired greeting panel for the student dashboard.
 * Neutral card surface (no shouting green background), Neucha display greeting,
 * standalone dark icons, and emerald/yellow accents strictly on primary controls.
 */
export function DashboardHero({
  firstName,
  initials,
  greeting,
  levelLabel,
  subjects,
  summary,
}: DashboardHeroProps) {
  const visibleSubjects = subjects.slice(0, 6);
  const hiddenSubjectCount = Math.max(0, subjects.length - visibleSubjects.length);

  return (
    <section
      aria-labelledby="dashboard-greeting"
      className="rounded-xl border border-border bg-card p-5 sm:p-6"
    >
      <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
        <div className="max-w-2xl space-y-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1
              id="dashboard-greeting"
              className="font-display text-3xl leading-none tracking-tight text-foreground sm:text-4xl"
            >
              {greeting}, {firstName || "there"}!
            </h1>
            <span className="inline-flex items-center rounded-md border border-[#15B54D]/35 bg-[#15B54D]/10 px-2.5 py-0.5 text-xs font-semibold text-[#13502D] dark:text-[#1FD15E]">
              {levelLabel ?? "Level not set"}
            </span>
          </div>

          <p className="max-w-xl text-sm text-muted-foreground">{summary}</p>

          {subjects.length > 0 ? (
            <ul className="flex flex-wrap items-center gap-1.5">
              {visibleSubjects.map((subject) => (
                <li
                  key={subject.id}
                  className="rounded-md border border-border bg-sr-tint px-2.5 py-1 text-xs font-medium text-foreground"
                >
                  {subject.name}
                </li>
              ))}
              {hiddenSubjectCount > 0 ? (
                <li className="rounded-md border border-border bg-sr-tint px-2.5 py-1 text-xs font-medium text-muted-foreground">
                  +{hiddenSubjectCount} more
                </li>
              ) : null}
            </ul>
          ) : (
            <p className="inline-flex rounded-md border border-dashed border-border px-2.5 py-1 text-xs font-medium text-muted-foreground">
              Add your subjects to personalise this space
            </p>
          )}
        </div>

        <div className="flex w-full flex-wrap items-center gap-2.5 lg:w-auto lg:flex-col lg:items-end">
          <div className="flex w-full flex-wrap items-center gap-2.5 sm:w-auto">
            <Button
              asChild
              size="default"
              className="h-9 flex-1 rounded-lg bg-[#15B54D] px-4 text-sm font-semibold text-white hover:bg-[#12A043] sm:flex-initial"
            >
              <Link href="/student/resources">
                <LibraryBig className="size-4" strokeWidth={1.75} aria-hidden />
                Continue learning
              </Link>
            </Button>
            <Button
              asChild
              size="default"
              variant="outline"
              className="h-9 flex-1 rounded-lg border-border bg-background px-4 text-sm font-medium text-foreground hover:border-[#15B54D]/60 hover:bg-muted/50 sm:flex-initial"
            >
              <Link href="/student/profile">
                <UserCog className="size-4 text-foreground" strokeWidth={1.75} aria-hidden />
                My studies
              </Link>
            </Button>
          </div>

          <div className="hidden items-center gap-2 text-xs text-muted-foreground lg:flex">
            <span
              aria-hidden
              className="flex size-6 items-center justify-center rounded-full border border-[#FFD926] bg-[#FFD926]/20 text-[11px] font-bold text-foreground"
            >
              {initials || "TU"}
            </span>
            <span>
              {firstName || "Student"} · {levelLabel ?? "Level not set"}
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
