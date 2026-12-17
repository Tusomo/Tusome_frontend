"use client";

import { Download, Wallet } from "lucide-react";
import Link from "next/link";
import * as React from "react";

import { DataTable, type Column } from "@/components/console/data-table";
import { FilterBar } from "@/components/console/filter-bar";
import { FilterChips, FilterSearch } from "@/components/console/filter-controls";
import { PageHeader } from "@/components/console/page-header";
import { PaginationControls } from "@/components/console/pagination-controls";
import { EmptyBlock, ErrorBlock, LoadingBlock } from "@/components/console/query-state";
import { PaymentStatusBadge } from "@/components/console/status-badge";
import { GrantSubjectsDialog } from "@/components/subscriptions/grant-subjects-dialog";
import { PaymentAuditDialog } from "@/components/subscriptions/payment-audit-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { PaymentSummary } from "@/lib/api/types";
import { formatDateTime, formatMoney } from "@/lib/format";
import { usePayments } from "@/lib/query/subscriptions";

const STATUS_OPTIONS = [
  { value: "all", label: "All" },
  { value: "pending", label: "Pending" },
  { value: "paid", label: "Paid" },
  { value: "failed", label: "Failed" },
  { value: "rejected", label: "Rejected" },
] as const;

const PURPOSE_OPTIONS = [
  { value: "all", label: "All payments" },
  { value: "renewal", label: "New / renewal" },
  { value: "plan_change", label: "Plan change" },
  { value: "balance", label: "Outstanding balance" },
] as const;

const METHOD_LABELS: Record<PaymentSummary["method"], string> = {
  mobile_money: "Mobile money",
};

/** Deep links (activity feed, audit dialog) pre-fill the search box. */
function initialSearch(): string {
  if (typeof window === "undefined") return "";
  return new URLSearchParams(window.location.search).get("search") ?? "";
}

export function PaymentsView() {
  const [page, setPage] = React.useState(1);
  const [status, setStatus] = React.useState<(typeof STATUS_OPTIONS)[number]["value"]>("pending");
  const [purpose, setPurpose] = React.useState<(typeof PURPOSE_OPTIONS)[number]["value"]>("all");
  const [from, setFrom] = React.useState("");
  const [to, setTo] = React.useState("");
  const [search, setSearch] = React.useState(initialSearch);
  const [term, setTerm] = React.useState(initialSearch);

  React.useEffect(() => {
    const timer = window.setTimeout(() => {
      setTerm(search.trim());
      setPage(1);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [search]);

  const { data, isPending, isError, refetch } = usePayments({
    page,
    search: term || undefined,
    status: status === "all" ? undefined : status,
    purpose: purpose === "all" ? undefined : purpose,
    date_from: from || undefined,
    date_to: to || undefined,
  });

  // The CSV comes from `/api/reports/export`, which streams Django's bytes; the
  // JSON proxy would hand the browser an envelope instead of a spreadsheet. The
  // export endpoint understands status and dates only, so the search term and
  // the purpose chips deliberately stay out of the link.
  const exportQuery = new URLSearchParams();
  if (status !== "all") exportQuery.set("status", status);
  if (from) exportQuery.set("date_from", from);
  if (to) exportQuery.set("date_to", to);
  const exportSuffix = exportQuery.toString();
  const exportHref = `/api/reports/export${exportSuffix ? `?${exportSuffix}` : ""}`;

  const columns: Column<PaymentSummary>[] = [
    {
      key: "student",
      header: "Student",
      cell: (row) => (
        <div className="space-y-0.5">
          <p className="font-medium">{row.student.full_name || row.student.email}</p>
          <p className="text-xs text-muted-foreground">{row.student.email}</p>
        </div>
      ),
    },
    {
      key: "plan",
      header: "Subscription",
      cell: (row) => (
        <div className="space-y-1">
          <p>{row.subscription_plan}</p>
          {row.purpose !== "renewal" ? (
            <Badge variant="outline">{row.purpose_label}</Badge>
          ) : null}
        </div>
      ),
    },
    {
      key: "amount",
      header: "Amount",
      cell: (row) => <span className="tabular-nums">{formatMoney(row.amount, row.currency)}</span>,
    },
    { key: "method", header: "Method", cell: (row) => METHOD_LABELS[row.method] },
    {
      key: "reference",
      header: "Reference",
      cell: (row) => (
        <span className="font-mono text-xs text-muted-foreground">{row.reference || "—"}</span>
      ),
    },
    { key: "status", header: "Status", cell: (row) => <PaymentStatusBadge status={row.status} /> },
    { key: "created", header: "Created", cell: (row) => formatDateTime(row.created_at) },
    {
      key: "actions",
      header: "Actions",
      className: "text-right",
      cell: (row) => (
        <div className="flex flex-wrap items-center justify-end gap-1.5">
          <Button asChild variant="ghost" size="sm">
            <Link
              href={`/admin/subscriptions?search=${encodeURIComponent(row.student.email)}`}
            >
              Subscription
            </Link>
          </Button>
          <Button asChild variant="ghost" size="sm">
            <Link href={`/admin/invoices?subscription=${row.subscription}`}>Invoice</Link>
          </Button>
          <PaymentAuditDialog payment={row} />
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Admin"
        title="Payments"
        description="Every online collection, straight from the provider. The webhook settles a payment automatically; reconcile closes anything the provider never confirmed."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button asChild variant="outline">
              <a
                href={exportHref}
                download
                title="Downloads the selected status and date range. The search and purpose filters are not applied to the CSV."
              >
                <Download className="size-4" aria-hidden />
                Export {status === "all" ? "all" : status} payments CSV
              </a>
            </Button>
            <GrantSubjectsDialog />
          </div>
        }
      />

      <FilterBar>
        <FilterSearch
          id="payment-search"
          value={search}
          onChange={setSearch}
          placeholder="Search reference or student"
          label="Search payments"
        />
        <FilterChips
          label="Payment status"
          value={status}
          options={STATUS_OPTIONS}
          onChange={(value) => {
            setStatus(value as (typeof STATUS_OPTIONS)[number]["value"]);
            setPage(1);
          }}
        />
        <FilterChips
          label="Purpose"
          value={purpose}
          options={PURPOSE_OPTIONS}
          onChange={(value) => {
            setPurpose(value as (typeof PURPOSE_OPTIONS)[number]["value"]);
            setPage(1);
          }}
        />
        <div className="flex flex-wrap items-end gap-2">
          <div className="space-y-1">
            <label htmlFor="payment-from" className="text-xs text-muted-foreground">
              Created from
            </label>
            <Input
              id="payment-from"
              type="date"
              value={from}
              onChange={(event) => {
                setFrom(event.target.value);
                setPage(1);
              }}
              className="w-40"
            />
          </div>
          <div className="space-y-1">
            <label htmlFor="payment-to" className="text-xs text-muted-foreground">
              Created to
            </label>
            <Input
              id="payment-to"
              type="date"
              value={to}
              onChange={(event) => {
                setTo(event.target.value);
                setPage(1);
              }}
              className="w-40"
            />
          </div>
        </div>
      </FilterBar>

      {isPending ? <LoadingBlock rows={4} label="Loading payments" /> : null}
      {isError ? (
        <ErrorBlock message="We could not load the payments." onRetry={() => refetch()} />
      ) : null}

      {data && data.results.length === 0 ? (
        <EmptyBlock
          icon={Wallet}
          title="No payments yet"
          description="Online collections appear here as soon as a student confirms a mobile money payment."
        />
      ) : null}

      {data && data.results.length > 0 ? (
        <>
          <DataTable
            columns={columns}
            rows={data.results}
            getRowKey={(row) => row.id}
            caption="Online payments"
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

