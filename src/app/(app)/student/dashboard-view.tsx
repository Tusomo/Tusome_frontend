"use client";

import {
  ArrowRight,
  BookOpen,
  Bot,
  CirclePlay,
  ClipboardCheck,
  CreditCard,
  Eye,
  GraduationCap,
  History,
  LibraryBig,
  Lock,
  Sparkles,
  Target,
  TrendingUp,
  Trophy,
  UserCog,
  Video,
  Wrench,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

import { DashboardResourceCard } from "@/components/console/dashboard-resource-card";
import { KpiCard } from "@/components/console/kpi-card";
import { PageHeader } from "@/components/console/page-header";
import { ProgressBar } from "@/components/console/progress-bar";
import { QuickAccess, type QuickAccessItem } from "@/components/console/quick-access";
import { EmptyBlock, LoadingBlock } from "@/components/console/query-state";
import { ResourcePreview } from "@/components/console/resource-preview";
import { RESOURCE_TYPE_ICONS, RESOURCE_TYPE_LABELS } from "@/components/console/resource-card";
import { ScoreRing } from "@/components/console/score-ring";
import { SubscriptionStatusBadge } from "@/components/console/status-badge";
import { SubjectCard } from "@/components/console/subject-card";
import { UpcomingActivities } from "@/components/console/upcoming-activities";
import { DashboardHero } from "@/components/student/dashboard-hero";
import { ToolLinkCard } from "@/components/tools/tool-link-card";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type {
  AssessmentKind,
  DashboardResourceCard as DashboardResource,
  ResourceContentType,
  StudentReport,
} from "@/lib/api/types";
import { formatClassTime, formatDate, formatDateTime } from "@/lib/format";
import { STUDENT_WIDGET } from "@/lib/integrations/nibble";
import { useDashboard } from "@/lib/query/reports";
import { cn } from "@/lib/utils";

const QUICK_ACCESS: QuickAccessItem[] = [
  {
    href: "/student/resources",
    label: "Study materials",
    description: "Browse every published resource.",
    icon: LibraryBig,
  },
  {
    href: "/student/past-papers",
    label: "Past papers",
    description: "Practise under exam conditions.",
    icon: BookOpen,
  },
  {
    href: "/student/classes",
    label: "Live classes",
    description: "Join a scheduled session.",
    icon: Video,
  },
  {
    href: "/student/assessments",
    label: "Assessments",
    description: "Sit a paper that is open now.",
    icon: ClipboardCheck,
  },
  {
    href: "/student/results",
    label: "Results",
    description: "Review your marked work.",
    icon: Trophy,
  },
  {
    href: "/student/subscription",
    label: "Subscription",
    description: "Manage your subscription and access.",
    icon: CreditCard,
  },
];

const ASSESSMENT_KIND_LABELS: Record<AssessmentKind, string> = {
  quiz: "Quiz",
  assignment: "Assignment",
  practice: "Practice",
  topic_test: "Topic test",
  continuous_assessment: "Continuous assessment",
  exam: "Exam",
  mock_exam: "Mock exam",
  scenario_based: "Scenario",
  practical: "Practical",
  revision: "Revision",
};

/** "1 resource" / "3 resources" without pulling in a pluralisation library. */
function count(value: number, singular: string, plural = `${singular}s`) {
  return `${value} ${value === 1 ? singular : plural}`;
}

function SectionHead({
  id,
  icon: Icon,
  title,
  description,
  href,
  linkLabel = "View all",
  action,
}: {
  id?: string;
  icon: LucideIcon;
  title: string;
  description?: string;
  href?: string;
  linkLabel?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div className="min-w-0 space-y-0.5">
        <h2
          id={id}
          className="flex items-center gap-2 font-heading text-lg font-semibold tracking-tight"
        >
          <Icon className="size-4 text-primary" aria-hidden />
          {title}
        </h2>
        {description ? <p className="text-sm text-muted-foreground">{description}</p> : null}
      </div>
      {action ??
        (href ? (
          <Link
            href={href}
            className="inline-flex items-center gap-1 rounded-md text-sm font-medium text-primary hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
          >
            {linkLabel}
            <ArrowRight className="size-3.5" aria-hidden />
          </Link>
        ) : null)}
    </div>
  );
}

const ACTIVITY_TONES = {
  primary: {
    wash: "from-primary/10",
    tile: "bg-primary/10 text-primary",
    ring: "hover:ring-primary/30",
  },
  purple: {
    wash: "from-sr-purple/15",
    tile: "bg-sr-purple/10 text-sr-purple",
    ring: "hover:ring-sr-purple/35",
  },
  green: {
    wash: "from-sr-green/15",
    tile: "bg-sr-green/10 text-sr-green",
    ring: "hover:ring-sr-green/35",
  },
  orange: {
    wash: "from-sr-orange/20",
    tile: "bg-sr-orange/15 text-sr-orange",
    ring: "hover:ring-sr-orange/35",
  },
  pink: {
    wash: "from-sr-pink/15",
    tile: "bg-sr-pink/15 text-sr-pink",
    ring: "hover:ring-sr-pink/40",
  },
  gold: {
    wash: "from-brand-gold/20",
    tile: "bg-brand-gold/20 text-brand-ink",
    ring: "hover:ring-brand-gold/40",
  },
} as const;

/**
 * Colour-blocked card for the "what is next" strip.
 *
 * Every card renders real report data; when a feed is empty the card says so
 * instead of showing a decorative placeholder.
 */
function ActivityCard({
  tone,
  icon: Icon,
  eyebrow,
  title,
  description,
  badge,
  action,
}: {
  tone: keyof typeof ACTIVITY_TONES;
  icon: LucideIcon;
  eyebrow: string;
  title: string;
  description: string;
  badge?: string;
  action?: ReactNode;
}) {
  const palette = ACTIVITY_TONES[tone];

  return (
    <article
      className={cn(
        "group relative flex h-full flex-col overflow-hidden rounded-2xl bg-card p-4 ring-1 ring-foreground/10 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-sm motion-reduce:hover:translate-y-0",
        palette.ring,
      )}
    >
      <div
        aria-hidden
        className={cn(
          "pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b to-transparent",
          palette.wash,
        )}
      />
      <div className="relative flex items-start justify-between gap-2">
        <span className={cn("flex size-9 items-center justify-center rounded-xl", palette.tile)}>
          <Icon className="size-4" aria-hidden />
        </span>
        {badge ? <Badge variant="secondary">{badge}</Badge> : null}
      </div>
      <p className="relative mt-3 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
        {eyebrow}
      </p>
      <h3 className="relative mt-1 line-clamp-2 font-heading text-sm font-semibold leading-snug">
        {title}
      </h3>
      <p className="relative mt-1 line-clamp-3 text-xs text-muted-foreground">{description}</p>
      {action ? <div className="relative mt-auto pt-3">{action}</div> : null}
    </article>
  );
}

function ResourceAction({ resource }: { resource: DashboardResource }) {
  if (!resource.can_open) {
    return (
      <Button asChild size="sm" variant="outline">
        <Link href="/student/subscription">
          <Lock className="size-4" aria-hidden />
          Subscribe to read
        </Link>
      </Button>
    );
  }

  return (
    <ResourcePreview
      resourceId={resource.id}
      trigger={
        <Button size="sm" variant="secondary">
          <Eye className="size-4" aria-hidden />
          Open
        </Button>
      }
    />
  );
}

const TYPE_ORDER: ResourceContentType[] = ["notes", "pdf", "video", "link", "other"];

const TYPE_BARS: Record<ResourceContentType, string> = {
  notes: "bg-primary",
  pdf: "bg-sr-purple",
  video: "bg-sr-orange",
  link: "bg-sr-green",
  other: "bg-sr-pink",
};

/**
 * Composition bar for `resources_by_type`.
 *
 * Only categories the API actually reports are drawn, so the bar never implies
 * a format the catalogue does not have.
 */
function ResourceMix({ data }: { data: Partial<Record<ResourceContentType, number>> }) {
  const entries = TYPE_ORDER.map((type) => ({ type, count: data[type] ?? 0 })).filter(
    (entry) => entry.count > 0,
  );
  const total = entries.reduce((sum, entry) => sum + entry.count, 0);

  if (total === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        No published resources yet. The mix appears as soon as tutors publish material.
      </p>
    );
  }

  const label = entries
    .map(
      (entry) =>
        `${RESOURCE_TYPE_LABELS[entry.type]} ${Math.round((entry.count / total) * 100)}%`,
    )
    .join(", ");

  return (
    <div className="space-y-3">
      <div
        role="img"
        aria-label={label}
        className="flex h-2.5 w-full overflow-hidden rounded-full bg-muted"
      >
        {entries.map((entry) => (
          <span
            key={entry.type}
            aria-hidden
            className={cn("h-full", TYPE_BARS[entry.type])}
            style={{ width: `${(entry.count / total) * 100}%` }}
          />
        ))}
      </div>
      <ul className="grid grid-cols-2 gap-x-4 gap-y-2 sm:grid-cols-3">
        {entries.map((entry) => (
          <li key={entry.type} className="flex items-center gap-2 text-xs">
            <span aria-hidden className={cn("size-2.5 rounded-full", TYPE_BARS[entry.type])} />
            <span className="truncate text-muted-foreground">
              {RESOURCE_TYPE_LABELS[entry.type]}
            </span>
            <span className="ml-auto font-medium tabular-nums">{entry.count}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function ResourceSection({
  title,
  description,
  icon: Icon,
  resources,
  showBookmark,
  empty,
  href,
}: {
  title: string;
  description: string;
  icon: LucideIcon;
  resources: DashboardResource[];
  showBookmark?: boolean;
  empty: ReactNode;
  href: string;
}) {
  return (
    <section className="space-y-3">
      <SectionHead icon={Icon} title={title} description={description} href={href} />
      {resources.length === 0 ? (
        empty
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {resources.slice(0, 4).map((resource) => (
            <li key={resource.id}>
              <DashboardResourceCard
                resource={resource}
                showBookmark={showBookmark}
                actions={<ResourceAction resource={resource} />}
              />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function trialCountdown(seconds: number | null): string {
  if (seconds === null) return "running";
  if (seconds <= 0) return "ending";
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  if (hours > 0) return `${hours}h ${minutes}m left`;
  return `${Math.max(minutes, 1)}m left`;
}

/** Only raise the trial banner during the final day, not for the whole trial. */
const TRIAL_WARNING_SECONDS = 24 * 60 * 60;

function AccessAlerts({ report }: { report: StudentReport }) {
  const { subscription, resource_access: access } = report;
  const suspended = subscription.access_status === "suspended";
  const owesBalance = Number(subscription.outstanding_balance) > 0;
  const trialExpired = access.reason === "trial_expired";
  const trialEnding =
    subscription.is_trial &&
    subscription.trial_seconds_remaining !== null &&
    subscription.trial_seconds_remaining > 0 &&
    subscription.trial_seconds_remaining <= TRIAL_WARNING_SECONDS;
  const genericLock =
    access.allowed === false &&
    report.totals.published_resources > 0 &&
    !suspended &&
    !trialExpired;

  const alerts: ReactNode[] = [];

  if (suspended) {
    alerts.push(
      <Alert key="suspended" variant="destructive">
        <Lock className="size-4" aria-hidden />
        <AlertTitle>Your access is paused</AlertTitle>
        <AlertDescription>
          {access.message ||
            "Access is paused until the outstanding balance is settled."}{" "}
          <Link href="/student/subscription" className="font-medium underline">
            Settle the balance
          </Link>
        </AlertDescription>
      </Alert>,
    );
  }

  if (!suspended && owesBalance) {
    alerts.push(
      <Alert key="balance">
        <CreditCard className="size-4" aria-hidden />
        <AlertTitle>Outstanding balance</AlertTitle>
        <AlertDescription>
          Part of this subscription is still unpaid. Settle it before the due date to keep
          access to classes and resources.{" "}
          <Link href="/student/subscription" className="font-medium underline">
            View balance
          </Link>
        </AlertDescription>
      </Alert>,
    );
  }

  if (trialExpired) {
    alerts.push(
      <Alert key="trial-expired">
        <Lock className="size-4" aria-hidden />
        <AlertTitle>Your free trial has ended</AlertTitle>
        <AlertDescription>
          {access.message ||
            "Your free trial has ended. Choose a plan to keep your class seats and resources."}{" "}
          <Link href="/student/subscription" className="font-medium underline">
            Choose a plan
          </Link>
        </AlertDescription>
      </Alert>,
    );
  }

  if (trialEnding) {
    alerts.push(
      <Alert key="trial-ending">
        <Sparkles className="size-4" aria-hidden />
        <AlertTitle>Your free trial ends soon</AlertTitle>
        <AlertDescription>
          {trialCountdown(subscription.trial_seconds_remaining)}
          {subscription.trial_end
            ? ` · ends ${formatDateTime(subscription.trial_end)}`
            : ""}
          . Convert to a paid plan to keep your subjects, classes and resources.{" "}
          <Link href="/student/subscription" className="font-medium underline">
            Choose a plan
          </Link>
        </AlertDescription>
      </Alert>,
    );
  }

  if (genericLock) {
    alerts.push(
      <Alert key="locked">
        <Lock className="size-4" aria-hidden />
        <AlertTitle>Your subscription unlocks every resource</AlertTitle>
        <AlertDescription>
          {access.message ||
            "An active subscription is required to open and download resources."}{" "}
          <Link href="/student/subscription" className="font-medium underline">
            View plans
          </Link>
        </AlertDescription>
      </Alert>,
    );
  }

  return alerts.length > 0 ? <div className="space-y-3">{alerts}</div> : null;
}

function PlanCard({ subscription }: { subscription: StudentReport["subscription"] }) {
  const summary = subscription.is_trial
    ? `Free trial · ${trialCountdown(subscription.trial_seconds_remaining)}${
        subscription.trial_end ? ` · ends ${formatDateTime(subscription.trial_end)}` : ""
      }.`
    : subscription.days_remaining === null
      ? "Choose your subjects to unlock live classes and every resource."
      : `${count(subscription.days_remaining, "day")} remaining${
          subscription.current_period_end
            ? ` · renews ${formatDate(subscription.current_period_end)}`
            : ""
        }.`;

  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <CreditCard className="size-4 text-primary" aria-hidden />
          Your subscription
        </CardTitle>
        <CardDescription>Access to classes and resources.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-heading text-base font-semibold">
            {subscription.plan ?? "No subscription"}
          </span>
          {subscription.status ? (
            <SubscriptionStatusBadge status={subscription.status} />
          ) : (
            <Badge variant="outline">Not subscribed</Badge>
          )}
        </div>
        <p className="text-sm text-muted-foreground">{summary}</p>
        <Button asChild variant="outline" size="sm" className="w-full">
          <Link href="/student/subscription">
            {subscription.is_trial
              ? "Convert to a paid plan"
              : subscription.status
                ? "Manage subscription"
                : "Choose subjects"}
          </Link>
        </Button>
      </CardContent>
    </Card>
  );
}

function RecentActivityCard({ entries }: { entries: StudentReport["recent_activity"] }) {
  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <History className="size-4 text-primary" aria-hidden />
          Recent activity
        </CardTitle>
        <CardDescription>Downloads and sessions you triggered.</CardDescription>
      </CardHeader>
      <CardContent>
        {entries.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            No activity recorded yet. Opening a resource or joining a class will show up here.
          </p>
        ) : (
          <ul className="divide-y divide-border">
            {entries.slice(0, 6).map((entry) => (
              <li key={entry.id} className="space-y-0.5 py-2 first:pt-0 last:pb-0">
                <p className="text-sm">{entry.message}</p>
                <p className="text-xs text-muted-foreground">
                  {formatDateTime(entry.created_at)}
                </p>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}

export function StudentDashboardView({
  firstName,
  initials,
  greeting,
}: {
  firstName: string;
  initials: string;
  greeting: string;
}) {
  const { data, isPending, isError } = useDashboard();

  if (isPending) {
    return (
      <div className="space-y-6">
        <PageHeader eyebrow="Student" title="Your revision space" />
        <LoadingBlock rows={4} label="Loading your dashboard" />
      </div>
    );
  }

  if (isError || !data || data.role !== "student") {
    return (
      <div className="space-y-6">
        <PageHeader eyebrow="Student" title="Your revision space" />
        {/* Keep the skeleton up instead of an error banner while the API retries. */}
        <LoadingBlock rows={4} label="Loading your dashboard" />
      </div>
    );
  }

  const report = data as StudentReport & { role: "student" };
  const { totals } = report;
  const subjects = report.profile.subjects;
  const hasSubjects = subjects.length > 0;
  const recommended = report.recommended_resources ?? [];
  const popular = report.popular_resources ?? [];
  const newest = report.newest_resources ?? [];
  const nextClass = report.upcoming_classes?.[0] ?? null;
  const nextAssessment = report.upcoming_assessments?.[0] ?? null;
  const latestResource = newest[0] ?? recommended[0] ?? null;
  const hasMarkedWork = totals.assessments_completed > 0;
  const classesLocked = report.class_access?.allowed === false;
  const assessmentsLocked = report.assessment_access?.allowed === false;
  const classProgress =
    totals.classes_enrolled > 0 ? (totals.classes_attended / totals.classes_enrolled) * 100 : 0;
  const assessmentProgress =
    totals.assessments_available > 0
      ? (totals.assessments_completed / totals.assessments_available) * 100
      : 0;
  const summary = hasSubjects
    ? `${count(totals.matching_resources, "published resource")} match your ${count(
        subjects.length,
        "subject",
      )}.`
    : `${count(
        totals.published_resources,
        "published resource",
      )} ready across the catalogue — choose your subjects to personalise this space.`;
  const LatestIcon = latestResource ? RESOURCE_TYPE_ICONS[latestResource.content_type] : Sparkles;

  return (
    <div className="space-y-8">
      <DashboardHero
        firstName={firstName}
        initials={initials}
        greeting={greeting}
        levelLabel={report.profile.academic_level_label}
        subjects={subjects}
        summary={summary}
      />

      <AccessAlerts report={report} />

      <section
        aria-label="Your totals"
        className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5"
      >
        <KpiCard
          label="Published resources"
          value={totals.published_resources}
          hint="Across the catalogue"
          icon={LibraryBig}
          tone="blue"
          href="/student/resources"
        />
        <KpiCard
          label="In your subjects"
          value={totals.matching_resources}
          hint={hasSubjects ? "Matched to your choices" : "Choose subjects to personalise"}
          icon={BookOpen}
          tone="purple"
          href={hasSubjects ? "/student/resources" : "/student/profile"}
        />
        <KpiCard
          label="Live classes"
          value={totals.classes_enrolled}
          hint={
            totals.classes_enrolled > 0
              ? `${totals.classes_attended} attended`
              : "No classes booked yet"
          }
          icon={Video}
          tone="green"
          href="/student/classes"
        />
        <KpiCard
          label="Assessments"
          value={totals.assessments_available}
          hint={`${totals.assessments_completed} completed`}
          icon={ClipboardCheck}
          tone="orange"
          href="/student/assessments"
        />
        <KpiCard
          label="Average score"
          value={hasMarkedWork ? `${totals.average_assessment_score}%` : "—"}
          hint={hasMarkedWork ? "Across marked attempts" : "No marked attempts yet"}
          icon={Trophy}
          tone="gold"
          href="/student/results"
        />
      </section>

      <section className="space-y-4" aria-labelledby="learning-heading">
        <SectionHead
          id="learning-heading"
          icon={Sparkles}
          title="Your learning today"
          description="Jump back in, or check what is coming up next."
          href="/student/resources"
          linkLabel="Browse resources"
        />
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <ActivityCard
            tone="primary"
            icon={CirclePlay}
            eyebrow="Continue learning"
            title={
              hasSubjects
                ? `${count(totals.matching_resources, "resource")} in your subjects`
                : `${count(totals.published_resources, "resource")} in the catalogue`
            }
            description={
              hasSubjects
                ? "Newest material matched to the subjects you chose."
                : "Browse everything tutors have published so far."
            }
            action={
              <Button asChild size="sm" variant="secondary">
                <Link href="/student/resources">
                  Browse resources
                  <ArrowRight className="size-3.5" aria-hidden />
                </Link>
              </Button>
            }
          />
          <ActivityCard
            tone="green"
            icon={Video}
            eyebrow="Next live class"
            title={
              classesLocked
                ? "Live classes are not in your subscription"
                : (nextClass?.title ?? "No live class scheduled")
            }
            description={
              classesLocked
                ? report.class_access.message
                : nextClass
                  ? `${nextClass.subject} · ${formatClassTime(nextClass.starts_at, nextClass.ends_at)}`
                  : "Your tutors will publish the next session here."
            }
            action={
              <Button asChild size="sm" variant="outline">
                <Link href={classesLocked ? "/student/subscription" : "/student/classes"}>
                  {classesLocked ? "View subjects" : "All classes"}
                </Link>
              </Button>
            }
          />
          <ActivityCard
            tone="orange"
            icon={ClipboardCheck}
            eyebrow="Next assessment"
            title={
              assessmentsLocked
                ? "Assessments are not in your subscription"
                : (nextAssessment?.title ?? "No assessment open right now")
            }
            description={
              assessmentsLocked
                ? report.assessment_access.message
                : nextAssessment
                  ? `${nextAssessment.subject} · closes ${formatDateTime(nextAssessment.closes_at)}`
                  : "New papers appear here as soon as they open."
            }
            badge={
              nextAssessment && !assessmentsLocked
                ? ASSESSMENT_KIND_LABELS[nextAssessment.kind]
                : undefined
            }
            action={
              <Button asChild size="sm" variant="outline">
                <Link
                  href={assessmentsLocked ? "/student/subscription" : "/student/assessments"}
                >
                  {assessmentsLocked ? "View plans" : "All assessments"}
                </Link>
              </Button>
            }
          />
          <ActivityCard
            tone="purple"
            icon={LatestIcon}
            eyebrow="Newest material"
            title={latestResource?.title ?? "Nothing published yet"}
            description={
              latestResource
                ? `${latestResource.subject.name} · ${latestResource.content_type_label}`
                : "New uploads from your tutors will appear here."
            }
            action={
              latestResource ? (
                <ResourceAction resource={latestResource} />
              ) : (
                <Button asChild size="sm" variant="outline">
                  <Link href="/student/resources">Browse</Link>
                </Button>
              )
            }
          />
        </div>
      </section>

      <section className="space-y-3" aria-labelledby="tools-heading">
        <SectionHead
          id="tools-heading"
          icon={Wrench}
          title="My tools"
          description="Extra tools that help you study."
        />
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <ToolLinkCard
            href="/student/tools"
            label={STUDENT_WIDGET.label}
            description={STUDENT_WIDGET.description}
            icon={Bot}
            className="sm:col-span-2"
          />
        </div>
      </section>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Target className="size-4 text-primary" aria-hidden />
              Academic performance
            </CardTitle>
            <CardDescription>
              Marked work and how much of what is available you have worked through.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="flex flex-col items-center gap-6 sm:flex-row">
              <ScoreRing
                value={hasMarkedWork ? totals.average_assessment_score : null}
                caption="Average score"
              />
              <div className="w-full space-y-4">
                <ProgressBar
                  label="Assessments completed"
                  value={assessmentProgress}
                  tone="primary"
                />
                <ProgressBar label="Classes attended" value={classProgress} tone="green" />
                <p className="text-xs text-muted-foreground">
                  {totals.assessments_completed} of {totals.assessments_available} assessments
                  completed · {totals.classes_attended} of {totals.classes_enrolled} classes
                  attended.
                </p>
              </div>
            </div>

            <div className="space-y-3 border-t border-border pt-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-heading text-sm font-semibold">Resource mix</h3>
                <Link
                  href="/student/resources"
                  className="text-xs font-medium text-primary hover:underline"
                >
                  Browse all
                </Link>
              </div>
              <ResourceMix data={report.resources_by_type ?? {}} />
            </div>

            <div className="grid gap-3 border-t border-border pt-4 sm:grid-cols-2">
              <div className="rounded-lg bg-sr-sky/70 p-3">
                <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                  By subject
                </p>
                <p className="mt-1 text-sm text-muted-foreground">
                  Per-subject averages are not reported on this dashboard yet.
                </p>
                <Button asChild variant="link" size="sm" className="mt-1 h-auto px-0">
                  <Link href="/student/results">
                    Open results
                    <ArrowRight className="size-3.5" aria-hidden />
                  </Link>
                </Button>
              </div>
              <div className="rounded-lg bg-sr-sky/70 p-3">
                <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                  Recent results
                </p>
                <p className="mt-1 text-sm text-muted-foreground">
                  {hasMarkedWork
                    ? "Your latest marks and feedback live in Results."
                    : "No marked assessments yet."}
                </p>
                <Button asChild variant="link" size="sm" className="mt-1 h-auto px-0">
                  <Link href="/student/results">
                    View results
                    <ArrowRight className="size-3.5" aria-hidden />
                  </Link>
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        <UpcomingActivities
          classes={report.upcoming_classes}
          assessments={report.upcoming_assessments}
          classHref="/student/classes"
          assessmentHref={(id) => `/student/assessments/${id}`}
          description="Classes and deadlines, soonest first."
          emptyMessage="Nothing scheduled. Your tutors will publish classes and assessments here."
        />
      </div>

      <section className="space-y-4" aria-labelledby="subjects-heading">
        <SectionHead
          id="subjects-heading"
          icon={GraduationCap}
          title="Your subjects"
          description={
            hasSubjects
              ? "Colour-coded shortcuts into the material that matches each subject."
              : "Choose the subjects you revise so everything here follows them."
          }
          action={
            <Button asChild variant="outline" size="sm">
              <Link href="/student/profile">
                <UserCog className="size-4" aria-hidden />
                Manage subjects
              </Link>
            </Button>
          }
        />
        {hasSubjects ? (
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {subjects.slice(0, 4).map((subject, index) => (
              <SubjectCard key={subject.id} subject={subject} index={index} />
            ))}
          </div>
        ) : (
          <EmptyBlock
            icon={GraduationCap}
            title="No subjects yet"
            description="Pick the subjects you are revising so resources and results follow them."
            action={
              <Button asChild size="sm">
                <Link href="/student/profile">Choose subjects</Link>
              </Button>
            }
          />
        )}
        {subjects.length > 4 ? (
          <p className="text-xs text-muted-foreground">
            +{subjects.length - 4} more subjects — manage the full list in My studies.
          </p>
        ) : null}
      </section>

      <ResourceSection
        title="Recommended for you"
        description={
          hasSubjects
            ? "Newest material in the subjects you chose."
            : "Newest material across the catalogue."
        }
        icon={Sparkles}
        resources={recommended}
        showBookmark
        href="/student/resources"
        empty={
          hasSubjects ? (
            <p className="text-sm text-muted-foreground">
              No published material in your subjects yet. New uploads appear here as soon as
              tutors publish them.
            </p>
          ) : (
            <EmptyBlock
              icon={BookOpen}
              title="Choose your subjects"
              description="Pick the subjects you are revising so this list can follow them."
              action={
                <Button asChild size="sm">
                  <Link href="/student/profile">Update my studies</Link>
                </Button>
              }
            />
          )
        }
      />

      <ResourceSection
        title="Popular resources"
        description="What other students download most."
        icon={TrendingUp}
        resources={popular}
        showBookmark
        href="/student/resources"
        empty={
          <p className="text-sm text-muted-foreground">
            Nothing has been published yet, so there is no download data to rank.
          </p>
        }
      />

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <RecentActivityCard entries={report.recent_activity} />
        </div>
        <PlanCard subscription={report.subscription} />
      </div>

      <QuickAccess
        items={QUICK_ACCESS}
        columns={3}
        description="The six places students open every week."
      />
    </div>
  );
}




