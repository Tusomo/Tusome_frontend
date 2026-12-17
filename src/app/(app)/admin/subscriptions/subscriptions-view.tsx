"use client";

import { FileText, Users } from "lucide-react";
import Link from "next/link";
import * as React from "react";

import { DataTable, type Column } from "@/components/console/data-table";
import { FilterBar } from "@/components/console/filter-bar";
import { FilterChips, FilterSearch } from "@/components/console/filter-controls";
import { PageHeader } from "@/components/console/page-header";
import { PaginationControls } from "@/components/console/pagination-controls";
import { EmptyBlock, ErrorBlock, LoadingBlock } from "@/components/console/query-state";
import {
  SubscriptionAccessBadge,
  SubscriptionStatusBadge,
} from "@/components/console/status-badge";
import { SubscriptionBillingDialog } from "@/components/subscriptions/subscription-billing-dialog";
import { SubscriptionEndDialog } from "@/components/subscriptions/subscription-end-dialog";
import { TrialLedger } from "@/components/subscriptions/trial-ledger";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { SubscriptionSummary } from "@/lib/api/types";
import { formatDate, formatMoney } from "@/lib/format";
import { useSubscriptions } from "@/lib/query/subscriptions";

const STATUS_OPTIONS = [
  { value: "all", label: "All" },
  { value: "pending_payment", label: "Awaiting payment" },
  { value: "trial_pending", label: "Trial requested" },
  { value: "trialing", label: "Trial" },
  { value: "active", label: "Active" },
  { value: "cancelled", label: "Cancelled" },
  { value: "expired", label: "Expired" },
] as const;

const ACCESS_OPTIONS = [
  { value: "all", label: "Any access" },
  { value: "active", label: "Access active" },
  { value: "suspended", label: "Suspended" },
] as const;

const BALANCE_OPTIONS = [
  { value: "all", label: "Any balance" },
  { value: "owing", label: "Money owed" },
  { value: "clear", label: "Settled" },
] as const;

/** Deep links (reports, invoices) may pre-select a filter. */
function initialParam(key: string): string {
  if (typeof window === "undefined") return "";
  return new URLSearchParams(window.location.search).get(key) ?? "";
}

export function SubscriptionsView() {
  const [page, setPage] = React.useState(1);
  const [status, setStatus] = React.useState<(typeof STATUS_OPTIONS)[number]["value"]>(
    (initialParam("status") as (typeof STATUS_OPTIONS)[number]["value"]) || "all",
  );
  const [access, setAccess] = React.useState<(typeof ACCESS_OPTIONS)[number]["value"]>(
    (initialParam("access_status") as (typeof ACCESS_OPTIONS)[number]["value"]) || "all",
  );
  const [balance, setBalance] = React.useState<(typeof BALANCE_OPTIONS)[number]["value"]>(
    initialParam("has_balance") === "true" ? "owing" : "all",
  );
  const [search, setSearch] = React.useState(() => initialParam("search"));
  const [term, setTerm] = React.useState(() => initialParam("search"));

  React.useEffect(() => {
    const timer = window.setTimeout(() => {
      setTerm(search.trim());
      setPage(1);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [search]);

  const { data, isPending, isError, refetch } = useSubscriptions({
    page,
    search: term || undefined,
    status: status === "all" ? undefined : status,
    access_status: access === "all" ? undefined : access,
    has_balance: balance === "all" ? undefined : balance === "owing",
  });

  const columns: Column<SubscriptionSummary>[] = [
    {
      key: "student",
      header: "Student",
      cell: (row) => (
        <div className="space-y-0.5">
          <p className="font-medium">{row.user.full_name || row.user.email}</p>
          <p className="text-xs text-muted-foreground">{row.user.email}</p>
        </div>
      ),
    },
    {
      key: "plan",
      header: "Coverage",
      cell: (row) => (
        <div className="space-y-1">
          <p>{row.display_name}</p>
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs text-muted-foreground tabular-nums">
              {formatMoney(row.effective_price, row.effective_currency)}
            </span>
            {row.subjects.length > 0 ? (
              <Badge variant="outline">
                {row.subjects.length} subject{row.subjects.length === 1 ? "" : "s"}
              </Badge>
            ) : null}
            {row.source === "admin_grant" ? <Badge variant="secondary">Granted</Badge> : null}
            {row.source === "trial" ? <Badge variant="outline">Trial</Badge> : null}
            {row.pending_plan ? (
              <Badge variant="outline">Pending: {row.pending_plan.name}</Badge>
            ) : null}
          </div>
        </div>
      ),
    },
    {
      key: "status",
      header: "Status",
      cell: (row) => (
        <div className="flex flex-wrap items-center gap-1.5">
          <SubscriptionStatusBadge status={row.status} />
          {row.is_live ? <SubscriptionAccessBadge status={row.access_status} /> : null}
        </div>
      ),
    },
    {
      key: "balance",
      header: "Balance",
      cell: (row) => {
        const owes = Number(row.outstanding_balance) > 0;
        return (
          <div className="space-y-0.5">
            <p className={owes ? "font-medium text-destructive tabular-nums" : "tabular-nums"}>
              {owes ? formatMoney(row.outstanding_balance, row.effective_currency) : "—"}
            </p>
            {owes && row.balance_due_at ? (
              <p className="text-xs text-muted-foreground">Due {formatDate(row.balance_due_at)}</p>
            ) : null}
          </div>
        );
      },
    },

    {
      key: "period",
      header: "Period ends",
      cell: (row) => (
        <div className="space-y-0.5">
          <p>{formatDate(row.current_period_end)}</p>
          <p className="text-xs text-muted-foreground">
            {row.days_remaining === null ? "—" : `${row.days_remaining} day(s) left`}
          </p>
          {row.trial_end ? (
            <p className="text-xs text-muted-foreground">
              Trial ends {formatDate(row.trial_end)}
            </p>
          ) : null}
        </div>
      ),
    },
    {
      key: "actions",
      header: "Actions",
      className: "text-right",
      cell: (row) => (
        <div className="flex flex-wrap items-center justify-end gap-1.5">
          <Button asChild variant="ghost" size="sm">
            <Link href={`/admin/invoices?subscription=${row.id}`}>
              <FileText className="size-4" aria-hidden />
              Invoice
            </Link>
          </Button>
          <SubscriptionBillingDialog subscription={row} />
          <SubscriptionEndDialog subscription={row} />
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Finance"
        title="Subscriptions"
        description="Every student subscription with its subject coverage, access state and balance. Collect the full price, an eligible deposit, or an exact outstanding balance by mobile money."
      />

      <TrialLedger />

      <FilterBar>
        <FilterSearch
          id="subscription-search"
          value={search}
          onChange={setSearch}
          placeholder="Search student name or e-mail"
          label="Search subscriptions"
        />
        <FilterChips
          label="Lifecycle"
          value={status}
          options={STATUS_OPTIONS}
          onChange={(value) => {
            setStatus(value as (typeof STATUS_OPTIONS)[number]["value"]);
            setPage(1);
          }}
        />
        <FilterChips
          label="Access"
          value={access}
          options={ACCESS_OPTIONS}
          onChange={(value) => {
            setAccess(value as (typeof ACCESS_OPTIONS)[number]["value"]);
            setPage(1);
          }}
        />
        <FilterChips
          label="Balance"
          value={balance}
          options={BALANCE_OPTIONS}
          onChange={(value) => {
            setBalance(value as (typeof BALANCE_OPTIONS)[number]["value"]);
            setPage(1);
          }}
        />
      </FilterBar>

      {isPending ? <LoadingBlock rows={4} label="Loading subscriptions" /> : null}
      {isError ? (
        <ErrorBlock message="We could not load the subscriptions." onRetry={() => refetch()} />
      ) : null}

      {data && data.results.length === 0 ? (
        <EmptyBlock
          icon={Users}
          title="No subscriptions match"
          description="Try clearing a filter, or grant a subscription from the Payments page."
        />
      ) : null}

      {data && data.results.length > 0 ? (
        <>
          <DataTable
            columns={columns}
            rows={data.results}
            getRowKey={(row) => row.id}
            caption="Student subscriptions"
          />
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

