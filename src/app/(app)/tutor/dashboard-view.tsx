"use client";

import {
  BookMarked,
  ClipboardList,
  Download,
  FileCheck2,
  FileClock,
  FileUp,
  FolderOpen,
  LibraryBig,
  PenLine,
  Video,
} from "lucide-react";
import Link from "next/link";

import { LiveClassStrip } from "@/components/classes/live-class-strip";
import { DashboardResourceCard } from "@/components/console/dashboard-resource-card";
import { PageHeader } from "@/components/console/page-header";
import { QuickAccess, type QuickAccessItem } from "@/components/console/quick-access";
import { DashboardSkeleton } from "@/components/console/query-state";
import { StatCard } from "@/components/console/stat-card";
import { TutorStatusBadge } from "@/components/console/status-badge";
import { UpcomingActivities } from "@/components/console/upcoming-activities";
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
import type { TutorReport } from "@/lib/api/types";
import { formatDateTime } from "@/lib/format";
import { useDashboard } from "@/lib/query/reports";

/** A live room must appear without a reload; the strip refreshes once a minute. */
const LIVE_REFRESH_MS = 60_000;

export function TutorDashboardView() {
  const { data, isPending, isError } = useDashboard({ refetchInterval: LIVE_REFRESH_MS });

  if (isPending || isError || !data || data.role !== "tutor") {
    return (
      <div className="space-y-6">
        <PageHeader eyebrow="Tutor" title="Your teaching dashboard" />
        <DashboardSkeleton label="Loading your dashboard" />
      </div>
    );
  }

  const report = data as TutorReport & { role: "tutor" };
  const approved = report.approval.status === "approved";
  const quickAccess: QuickAccessItem[] = [
    ...(approved
      ? [
          {
            href: "/tutor/resources/new",
            label: "Upload",
            description: "Publish new material.",
            icon: FileUp,
          },
        ]
      : []),
    {
      href: "/tutor/resources",
      label: "My resources",
      description: "Drafts, reviews and published work.",
      icon: LibraryBig,
    },
    {
      href: "/tutor/marking",
      label: "Marking queue",
      description: "Grade submitted attempts.",
      icon: PenLine,
    },
    {
      href: "/tutor/questions",
      label: "Question bank",
      description: "Reuse questions across papers.",
      icon: BookMarked,
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Tutor"
        title="Your teaching dashboard"
        description="Everything here reflects your own uploads and approvals."
        actions={
          <>
            <Button asChild variant="outline">
              <Link href="/tutor/resources">
                <LibraryBig className="size-4" aria-hidden />
                My resources
              </Link>
            </Button>
            {approved ? (
              <Button asChild>
                <Link href="/tutor/resources/new">
                  <FileUp className="size-4" aria-hidden />
                  Upload resource
                </Link>
              </Button>
            ) : null}
          </>
        }
      />

      <div className="flex flex-wrap items-center gap-2 text-sm">
        <span className="text-muted-foreground">Approval status</span>
        {report.approval.status ? (
          <TutorStatusBadge status={report.approval.status} />
        ) : (
          <Badge variant="outline">Not applied</Badge>
        )}
      </div>

      {!approved ? (
        <Alert>
          <FileClock className="size-4" aria-hidden />
          <AlertTitle>Uploads are locked until an administrator approves you</AlertTitle>
          <AlertDescription>
            Your application is being reviewed. You can keep your qualification and biography
            up to date in Settings.
          </AlertDescription>
        </Alert>
      ) : null}

      <LiveClassStrip classes={report.live_classes} />

      <section
        aria-label="Your totals"
        className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5"
      >
        <StatCard
          label="Published"
          value={report.totals.published}
          hint={`${report.totals.resources} resources in total`}
          icon={FileCheck2}
          href="/tutor/resources?status=published"
        />
        <StatCard
          label="In review"
          value={report.totals.pending}
          hint={`${report.totals.drafts} drafts`}
          icon={FileClock}
          tone={report.totals.pending > 0 ? "warning" : "default"}
          href="/tutor/resources?status=pending"
        />
        <StatCard
          label="Live classes"
          value={report.totals.classes_live}
          hint={`${report.totals.classes_upcoming} scheduled · ${report.totals.class_students} students enrolled`}
          icon={Video}
          tone={report.totals.classes_live > 0 ? "warning" : "default"}
          href="/tutor/classes"
        />
        <StatCard
          label="Assessments"
          value={report.totals.assessments_published}
          hint={`${report.totals.submissions_awaiting_marking} awaiting marking`}
          icon={ClipboardList}
          tone={report.totals.submissions_awaiting_marking > 0 ? "warning" : "default"}
          href="/tutor/assessments"
        />
        <StatCard
          label="Downloads"
          value={report.totals.downloads}
          hint={`${report.totals.views} views`}
          icon={Download}
          tone="success"
          href="/tutor/resources"
          className="col-span-2 md:col-span-1"
        />
      </section>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="min-w-0 space-y-4 lg:col-span-2">
          <Card className="rounded-xl border border-border bg-card shadow-none ring-0">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 font-display text-2xl font-normal tracking-tight text-foreground">
                <Download className="size-5 text-foreground" strokeWidth={1.75} aria-hidden />
                Most downloaded resources
              </CardTitle>
              <CardDescription>Your published work, ranked by downloads.</CardDescription>
            </CardHeader>
            <CardContent>
              {report.top_resources.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  Nothing published yet. Submit a resource and it appears here once approved.
                </p>
              ) : (
                <ul className="grid gap-3 sm:grid-cols-2">
                  {report.top_resources.slice(0, 4).map((resource) => (
                    <li key={resource.id} className="min-w-0">
                      <DashboardResourceCard
                        resource={resource}
                        href={`/tutor/resources/${resource.id}`}
                      />
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>

          <Card className="rounded-xl border border-border bg-card shadow-none ring-0">
            <CardHeader>
              <CardTitle className="font-display text-2xl font-normal tracking-tight text-foreground">
                Your recent activity
              </CardTitle>
              <CardDescription>Uploads, submissions and downloads you triggered.</CardDescription>
            </CardHeader>
            <CardContent>
              {report.recent_activity.length === 0 ? (
                <p className="text-sm text-muted-foreground">No activity recorded yet.</p>
              ) : (
                <ul className="divide-y divide-border">
                  {report.recent_activity.map((entry) => (
                    <li key={entry.id} className="space-y-0.5 py-2 first:pt-0 last:pb-0">
                      <p className="text-sm break-words">{entry.message}</p>
                      <p className="text-xs text-muted-foreground">
                        {formatDateTime(entry.created_at)}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="min-w-0 space-y-4">
          <UpcomingActivities
            classes={report.upcoming_classes}
            assessments={report.upcoming_assessments}
            classHref="/tutor/classes"
            assessmentHref={(id) => `/tutor/assessments/${id}`}
            description="Your next classes and deadlines."
            emptyMessage="Nothing scheduled yet. Publish a class or assessment to fill this list."
          />

          <QuickAccess
            items={quickAccess}
            description="The pages you use every teaching day."
          />

          <Card className="rounded-xl border border-border bg-card shadow-none ring-0">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 font-display text-2xl font-normal tracking-tight text-foreground">
                <FolderOpen className="size-5 text-foreground" strokeWidth={1.75} aria-hidden />
                Assigned subjects
              </CardTitle>
              <CardDescription>You can only upload to these.</CardDescription>
            </CardHeader>
            <CardContent>
              {report.approval.assigned_subjects.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No subjects assigned yet — ask an administrator.
                </p>
              ) : (
                <ul className="flex flex-wrap gap-2">
                  {report.approval.assigned_subjects.map((subject) => (
                    <li key={subject.id}>
                      <Badge variant="secondary">{subject.name}</Badge>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}