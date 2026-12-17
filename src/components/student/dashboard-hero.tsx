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
 * Welcome panel for the student dashboard.
 *
 * The decorative shapes are `aria-hidden` and the gradient is built from the
 * primary token, so the panel keeps its contrast in both light and dark themes
 * without hardcoded palette values on text.
 */
export function DashboardHero({
  firstName,
  initials,
  greeting,
  levelLabel,
  subjects,
  summary,
}: DashboardHeroProps) {
  const visibleSubjects = subjects.slice(0, 5);
  const hiddenSubjectCount = Math.max(0, subjects.length - visibleSubjects.length);

  return (
    <section
      aria-labelledby="dashboard-greeting"
      className="relative isolate overflow-hidden rounded-2xl bg-primary p-5 text-primary-foreground shadow-sm sm:p-7"
    >
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute -top-24 -right-16 size-64 rounded-full bg-brand-gold/25 blur-3xl" />
        <div className="absolute -bottom-28 -left-12 size-60 rounded-full bg-primary-foreground/10 blur-3xl" />
        <div className="absolute top-1/2 right-1/4 size-48 -translate-y-1/2 rounded-full border border-primary-foreground/10" />
      </div>

      <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
        <div className="max-w-2xl space-y-3">
          <p className="text-xs font-semibold tracking-[0.18em] text-primary-foreground/70 uppercase">
            Student · {levelLabel ?? "Level not set"}
          </p>
          <h1
            id="dashboard-greeting"
            className="font-heading text-2xl font-semibold tracking-tight sm:text-3xl"
          >
            {greeting}, {firstName || "there"}
          </h1>
          <p className="max-w-xl text-sm text-primary-foreground/80">{summary}</p>

          {subjects.length > 0 ? (
            <ul className="flex flex-wrap items-center gap-1.5 pt-1">
              {visibleSubjects.map((subject) => (
                <li
                  key={subject.id}
                  className="rounded-full bg-primary-foreground/10 px-2.5 py-1 text-xs font-medium ring-1 ring-primary-foreground/15"
                >
                  {subject.name}
                </li>
              ))}
              {hiddenSubjectCount > 0 ? (
                <li className="rounded-full bg-primary-foreground/10 px-2.5 py-1 text-xs font-medium ring-1 ring-primary-foreground/15">
                  +{hiddenSubjectCount} more
                </li>
              ) : null}
            </ul>
          ) : (
            <p className="inline-flex rounded-full bg-primary-foreground/10 px-2.5 py-1 text-xs font-medium ring-1 ring-primary-foreground/15">
              Add your subjects to personalise this space
            </p>
          )}

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <Button
              asChild
              size="lg"
              className="h-10 bg-brand-gold px-4 text-sr-on-accent hover:bg-brand-gold/90"
            >
              <Link href="/student/resources">
                <LibraryBig className="size-4" aria-hidden />
                Continue learning
              </Link>
            </Button>
            <Button
              asChild
              size="lg"
              variant="secondary"
              className="h-10 bg-primary-foreground/10 px-4 text-primary-foreground ring-1 ring-primary-foreground/20 hover:bg-primary-foreground/20"
            >
              <Link href="/student/profile">
                <UserCog className="size-4" aria-hidden />
                My studies
              </Link>
            </Button>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-3 self-start rounded-xl bg-primary-foreground/10 px-3 py-2 ring-1 ring-primary-foreground/15">
          <span
            aria-hidden
            className="flex size-10 items-center justify-center rounded-full bg-primary-foreground/15 text-sm font-semibold tracking-wide ring-2 ring-primary-foreground/25"
          >
            {initials || "SR"}
          </span>
          <div className="text-xs leading-tight">
            <p className="font-semibold">{firstName || "Student"}</p>
            <p className="text-primary-foreground/70">{levelLabel ?? "Level not set"}</p>
          </div>
        </div>
      </div>
    </section>
  );
}
