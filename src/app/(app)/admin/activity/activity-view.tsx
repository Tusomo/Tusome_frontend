"use client";

import Link from "next/link";
import * as React from "react";

import { FilterBar } from "@/components/console/filter-bar";
import { FilterSearch, FilterSelect } from "@/components/console/filter-controls";
import { PageHeader } from "@/components/console/page-header";
import { PaginationControls } from "@/components/console/pagination-controls";
import { EmptyBlock, ErrorBlock, LoadingBlock } from "@/components/console/query-state";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { formatDateTime } from "@/lib/format";
import { useActivityFeed } from "@/lib/query/reports";

const ACTION_OPTIONS = [
  { value: "all", label: "All events" },
  { value: "user.registered", label: "Account registered" },
  { value: "user.created", label: "Account created" },
  { value: "user.updated", label: "Account updated" },
  { value: "user.activated", label: "Account activated" },
  { value: "user.deactivated", label: "Account deactivated" },
  { value: "user.deleted", label: "Account removed" },
  { value: "tutor.approved", label: "Tutor approved" },
  { value: "tutor.rejected", label: "Tutor rejected" },
  { value: "tutor.subject_assigned", label: "Tutor assigned to subject" },
  { value: "subject.created", label: "Subject created" },
  { value: "subject.updated", label: "Subject updated" },
  { value: "subject.deleted", label: "Subject removed" },
  { value: "topic.created", label: "Topic created" },
  { value: "topic.updated", label: "Topic updated" },
  { value: "topic.deleted", label: "Topic removed" },
  { value: "resource.uploaded", label: "Resource uploaded" },
  { value: "resource.updated", label: "Resource updated" },
  { value: "resource.submitted", label: "Resource submitted for review" },
  { value: "resource.published", label: "Resource published" },
  { value: "resource.rejected", label: "Resource rejected" },
  { value: "resource.downloaded", label: "Resource downloaded" },
  { value: "resource.deleted", label: "Resource removed" },
  { value: "billing.configuration_updated", label: "Billing configuration updated" },
  { value: "plan.created", label: "Plan created" },
  { value: "plan.updated", label: "Plan updated" },
  { value: "plan.deleted", label: "Plan removed" },
  { value: "subscription.created", label: "Subscription started" },
  { value: "subscription.activated", label: "Subscription activated" },
  { value: "subscription.cancelled", label: "Subscription cancelled" },
  { value: "subscription.expired", label: "Subscription expired" },
  { value: "subscription.plan_change_requested", label: "Plan change requested" },
  { value: "subscription.plan_changed", label: "Plan changed" },
  { value: "payment.initiated", label: "Online payment started" },
  { value: "payment.confirmed", label: "Payment confirmed" },
  { value: "payment.failed", label: "Payment failed" },
  { value: "payment.rejected", label: "Payment rejected" },
  { value: "class.created", label: "Class scheduled" },
  { value: "class.updated", label: "Class updated" },
  { value: "class.cancelled", label: "Class cancelled" },
  { value: "class.enrolled", label: "Student enrolled" },
  { value: "class.unenrolled", label: "Student left a class" },
  { value: "class.attendance_marked", label: "Attendance recorded" },
  { value: "class.material_added", label: "Class material shared" },
  { value: "class.material_deleted", label: "Class material removed" },
  { value: "class.comment_added", label: "Class comment posted" },
  { value: "class.comment_moderated", label: "Class comment moderated" },
  { value: "integration.zoom_host_assigned", label: "Zoom host assigned" },
];

/** Where an administrator goes to act on an event, keyed by action prefix. */
const ACTION_LINKS: Record<string, string> = {
  user: "/admin/users",
  tutor: "/admin/tutors",
  subject: "/admin/subjects",
  topic: "/admin/subjects",
  resource: "/admin/resources",
  billing: "/admin/billing",
  plan: "/admin/billing",
  subscription: "/admin/subscriptions",
  payment: "/admin/payments",
  class: "/admin/classes",
  integration: "/admin/classes",
};

function linkFor(action: string): string | null {
  const prefix = action.split(".")[0] ?? "";
  return ACTION_LINKS[prefix] ?? null;
}

export function ActivityView() {
  const [action, setAction] = React.useState("all");
  const [search, setSearch] = React.useState("");
  const [page, setPage] = React.useState(1);

  const feed = useActivityFeed({
    action: action === "all" ? undefined : action,
    search,
    page,
    page_size: 20,
  });

  const rows = feed.data?.results ?? [];

  return (
    <div className="space-y-4">
      <PageHeader
        eyebrow="Admin"
        title="Activity log"
        description="An append-only trail of account, taxonomy and resource events."
      />

      <FilterBar>
        <FilterSelect
          id="activity-action"
          label="Filter by event"
          value={action}
          options={ACTION_OPTIONS}
          onValueChange={(value) => {
            setAction(value);
            setPage(1);
          }}
          className="col-span-2 sm:w-56"
        />
        <FilterSearch
          id="activity-search"
          placeholder="Message or actor email"
          value={search}
          onChange={(value) => {
            setSearch(value);
            setPage(1);
          }}
          className="sm:ml-auto"
        />
      </FilterBar>

      {feed.isPending ? <LoadingBlock rows={6} label="Loading activity" /> : null}

      {feed.isError ? (
        <ErrorBlock message="Activity could not be loaded." onRetry={() => feed.refetch()} />
      ) : null}

      {!feed.isPending && !feed.isError && rows.length === 0 ? (
        <EmptyBlock
          title="No matching activity"
          description="Events appear here as soon as people start using the platform."
        />
      ) : null}

      {rows.length > 0 ? (
        <Card>
          <CardHeader>
            <CardTitle>Events</CardTitle>
            <CardDescription>{feed.data?.count} recorded events.</CardDescription>
          </CardHeader>
          <CardContent>
            <ol className="space-y-4">
              {rows.map((entry) => (
                <li key={entry.id} className="flex flex-col gap-1 border-b border-border pb-3 last:border-0 last:pb-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="outline">{entry.action_label}</Badge>
                    <span className="text-xs text-muted-foreground">
                      {formatDateTime(entry.created_at)}
                    </span>
                  </div>
                  <p className="text-sm">{entry.message}</p>
                  <p className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                    <span>{entry.actor?.full_name || entry.actor?.email || "System"}</span>
                    {linkFor(entry.action) ? (
                      <Link
                        href={linkFor(entry.action) ?? "#"}
                        className="underline underline-offset-4 hover:text-foreground"
                      >
                        Open
                      </Link>
                    ) : null}
                  </p>
                </li>
              ))}
            </ol>
          </CardContent>
        </Card>
      ) : null}

      {feed.data ? (
        <PaginationControls
          page={feed.data.page}
          numPages={feed.data.num_pages}
          count={feed.data.count}
          disabled={feed.isFetching}
          onPageChange={setPage}
        />
      ) : null}
    </div>
  );
}
