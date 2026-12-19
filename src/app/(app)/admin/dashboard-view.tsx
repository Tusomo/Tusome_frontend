"use client";

import {
  Activity,
  BookOpen,
  CalendarDays,
  CheckCheck,
  CreditCard,
  Download,
  FileCheck2,
  GraduationCap,
  Radio,
  ShieldCheck,
  Users,
  Wallet,
} from "lucide-react";
import Link from "next/link";

import { LiveClassStrip } from "@/components/classes/live-class-strip";
import { PageHeader } from "@/components/console/page-header";
import { QuickAccess, type QuickAccessItem } from "@/components/console/quick-access";
import { DashboardSkeleton } from "@/components/console/query-state";
import { StatCard } from "@/components/console/stat-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { OverviewReport } from "@/lib/api/types";
import { formatDateTime } from "@/lib/format";
import { useDashboard } from "@/lib/query/reports";

/** A live room must appear without a reload; the strip refreshes once a minute. */
const LIVE_REFRESH_MS = 60_000;

const QUICK_ACCESS: QuickAccessItem[] = [
  {
    href: "/admin/resources?status=pending",
    label: "Review queue",
    description: "Approve or reject uploads.",
    icon: ShieldCheck,
  },
  {
    href: "/admin/marking",
    label: "Marking",
    description: "Grade submitted attempts.",
    icon: CheckCheck,
  },
  {
    href: "/admin/payments",
    label: "Payments",
    description: "Verify mobile-money receipts.",
    icon: Wallet,
  },
  {
    href: "/admin/activity",
    label: "Activity log",
    description: "Audit every platform change.",
    icon: Activity,
  },
];

export function AdminDashboardView() {
  const { data, isPending, isError } = useDashboard({ refetchInterval: LIVE_REFRESH_MS });

  if (isPending || isError || !data || data.role !== "admin") {
    return (
      <div className="space-y-6">
        <PageHeader eyebrow="Admin" title="Operations overview" />
        <DashboardSkeleton label="Loading platform overview" />
      </div>
    );
  }

  const report = data as OverviewReport & { role: "admin" };
  const attention = [
    {
      href: "/admin/resources?status=pending",
      label: "Resources in review",
      count: report.pending.resource_reviews,
    },
    {
      href: "/admin/tutors?status=pending",
      label: "Tutor applications",
      count: report.pending.tutor_applications,
    },
    {
      href: "/admin/payments?status=pending",
      label: "Pending payments",
      count: report.pending.pending_payments,
    },
    {
      href: "/admin/marking",
      label: "Attempts awaiting marking",
      count: report.pending.attempts_awaiting_marking,
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Admin"
        title="Operations overview"
        description="Live counts from the API — no sample data."
        actions={
          <>
            <Button asChild variant="outline">
              <Link href="/admin/resources?status=pending">
                <ShieldCheck className="size-4" aria-hidden />
                Review queue
              </Link>
            </Button>
            <Button asChild>
              <Link href="/admin/subjects">
                <BookOpen className="size-4" aria-hidden />
                Manage subjects
              </Link>
            </Button>
          </>
        }
      />

      <LiveClassStrip classes={report.live_classes} />

      <section
        aria-label="Key totals"
        className="grid grid-cols-2 gap-3 md:grid-cols-3 2xl:grid-cols-6"
      >
        <StatCard
          label="Live classes"
          value={report.totals.classes_live}
          hint={`${report.totals.classes_scheduled} scheduled`}
          icon={Radio}
          tone={report.totals.classes_live > 0 ? "warning" : "default"}
          href="/admin/classes"
        />
        <StatCard
          label="Users"
          value={report.totals.users}
          hint={`${report.totals.students} students`}
          icon={Users}
          href="/admin/users"
        />
        <StatCard
          label="Tutors"
          value={report.totals.tutors}
          hint={`${report.pending.tutor_applications} awaiting approval`}
          icon={GraduationCap}
          tone={report.pending.tutor_applications > 0 ? "warning" : "default"}
          href="/admin/tutors"
        />
        <StatCard
          label="Published resources"
          value={report.totals.published_resources}
          hint={`${report.pending.resource_reviews} in review`}
          icon={FileCheck2}
          tone={report.pending.resource_reviews > 0 ? "warning" : "default"}
          href="/admin/resources?status=published"
        />
        <StatCard
          label="Downloads"
          value={report.totals.downloads}
          hint={`${report.totals.views} views`}
          icon={Download}
          tone="success"
          href="/admin/resources"
        />
        <StatCard
          label="Active subscriptions"
          value={report.totals.active_subscriptions}
          hint={`${report.pending.pending_payments} awaiting settlement`}
          icon={CreditCard}
          tone={report.pending.pending_payments > 0 ? "warning" : "default"}
          href="/admin/subscriptions"
        />
      </section>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="min-w-0 space-y-4 lg:col-span-2">
          <Card className="rounded-xl border border-border bg-card shadow-none ring-0">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 font-display text-2xl font-normal tracking-tight text-foreground">
                <BookOpen className="size-5 text-foreground" strokeWidth={1.75} aria-hidden />
                Subject coverage
              </CardTitle>
              <CardDescription>Published resources per active subject.</CardDescription>
              <CardAction>
                <Button asChild variant="ghost" size="sm">
                  <Link href="/admin/subjects">Manage</Link>
                </Button>
              </CardAction>
            </CardHeader>
            <CardContent>
              {report.top_subjects.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No subjects yet — create one to start building the catalogue.
                </p>
              ) : (
                <ul className="divide-y divide-border">
                  {report.top_subjects.map((subject) => (
                    <li
                      key={subject.id}
                      className="flex items-center justify-between gap-3 py-2 text-sm first:pt-0 last:pb-0"
                    >
                      <span className="min-w-0">
                        <span className="block truncate font-medium">
                          {subject.name}
                          <span className="ml-1.5 text-xs text-muted-foreground">
                            {subject.code}
                          </span>
                        </span>
                        <span className="block text-xs text-muted-foreground">
                          {subject.topic_count} topics
                        </span>
                      </span>
                      <Badge variant="secondary" className="shrink-0 tabular-nums">
                        {subject.published_count} published
                      </Badge>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>

          <Card className="rounded-xl border border-border bg-card shadow-none ring-0">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 font-display text-2xl font-normal tracking-tight text-foreground">
                <Activity className="size-5 text-foreground" strokeWidth={1.75} aria-hidden />
                Recent activity
              </CardTitle>
              <CardDescription>Every moderation and account change is logged.</CardDescription>
              <CardAction>
                <Button asChild variant="ghost" size="sm">
                  <Link href="/admin/activity">View all</Link>
                </Button>
              </CardAction>
            </CardHeader>
            <CardContent>
              {report.recent_activity.length === 0 ? (
                <p className="text-sm text-muted-foreground">Nothing has happened yet.</p>
              ) : (
                <ul className="divide-y divide-border">
                  {report.recent_activity.map((entry) => (
                    <li key={entry.id} className="space-y-0.5 py-2 first:pt-0 last:pb-0">
                      <p className="text-sm break-words">{entry.message}</p>
                      <p className="text-xs text-muted-foreground">
                        {entry.actor} · {formatDateTime(entry.created_at)}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="min-w-0 space-y-4">
          <Card className="rounded-xl border border-border bg-card shadow-none ring-0">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 font-display text-2xl font-normal tracking-tight text-foreground">
                <ShieldCheck className="size-5 text-foreground" strokeWidth={1.75} aria-hidden />
                Needs attention
              </CardTitle>
              <CardDescription>Queues that unblock students and tutors.</CardDescription>
            </CardHeader>
            <CardContent>
              <ul className="divide-y divide-border">
                {attention.map((item) => (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      className="flex items-center justify-between gap-3 py-2 text-sm hover:text-primary"
                    >
                      <span className="min-w-0 truncate">{item.label}</span>
                      <Badge
                        variant={item.count > 0 ? "default" : "outline"}
                        className="shrink-0 tabular-nums"
                      >
                        {item.count}
                      </Badge>
                    </Link>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>

          <QuickAccess
            items={QUICK_ACCESS}
            description="The shortcuts that clear a queue."
          />

          <Card className="rounded-xl border border-border bg-card shadow-none ring-0">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 font-display text-2xl font-normal tracking-tight text-foreground">
                <CalendarDays className="size-5 text-foreground" strokeWidth={1.75} aria-hidden />
                Last 7 days
              </CardTitle>
              <CardDescription>Fresh activity across the platform.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              {[
                { label: "New accounts", value: report.recent_7_days.new_users },
                { label: "Uploads", value: report.recent_7_days.uploads },
                { label: "Published", value: report.recent_7_days.published_resources },
              ].map((row) => (
                <p key={row.label} className="flex items-center justify-between gap-2">
                  <span className="text-muted-foreground">{row.label}</span>
                  <span className="font-medium tabular-nums">{row.value}</span>
                </p>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}