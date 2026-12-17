"use client";

import { FileText, X } from "lucide-react";
import Link from "next/link";
import * as React from "react";

import { DataTable, type Column } from "@/components/console/data-table";
import { FilterBar } from "@/components/console/filter-bar";
import { FilterChips, FilterSearch } from "@/components/console/filter-controls";
import { PageHeader } from "@/components/console/page-header";
import { PaginationControls } from "@/components/console/pagination-controls";
import { EmptyBlock, ErrorBlock, LoadingBlock } from "@/components/console/query-state";
import { InvoiceStatusBadge } from "@/components/console/status-badge";
import { InvoiceDetailDialog } from "@/components/subscriptions/invoice-detail-dialog";
import { InvoiceDownloadButton } from "@/components/subscriptions/invoice-download-button";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { InvoiceSummary } from "@/lib/api/types";
import { formatDate, formatMoney } from "@/lib/format";
import { useInvoices } from "@/lib/query/subscriptions";

const STATUS_OPTIONS = [
  { value: "all", label: "All" },
  { value: "open", label: "Balance open" },
  { value: "paid", label: "Paid" },
  { value: "void", label: "Void" },
] as const;

/** Deep links from a subscription pre-select its id. */
function initialParam(key: string): string {
  if (typeof window === "undefined") return "";
  return new URLSearchParams(window.location.search).get(key) ?? "";
}

export function InvoicesView() {
  const [page, setPage] = React.useState(1);
  const [status, setStatus] = React.useState<(typeof STATUS_OPTIONS)[number]["value"]>("all");
  const [from, setFrom] = React.useState("");
  const [to, setTo] = React.useState("");
  const [search, setSearch] = React.useState(() => initialParam("search"));
  const [term, setTerm] = React.useState(() => initialParam("search"));
  const [subscription] = React.useState(() => initialParam("subscription"));

  React.useEffect(() => {
    const timer = window.setTimeout(() => {
      setTerm(search.trim());
      setPage(1);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [search]);

  const { data, isPending, isError, refetch } = useInvoices({
    page,
    search: term || undefined,
    status: status === "all" ? undefined : status,
    date_from: from || undefined,
    date_to: to || undefined,
    subscription: subscription || undefined,
  });

  const columns: Column<InvoiceSummary>[] = [
    {
      key: "number",
      header: "Invoice",
      cell: (row) => (
        <div className="space-y-0.5">
          <p className="font-mono text-xs font-medium">{row.number}</p>
          <p className="text-xs text-muted-foreground">Issued {formatDate(row.issued_at)}</p>
        </div>
      ),
    },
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
    { key: "plan", header: "Subscription", cell: (row) => row.subscription_plan },
    {
      key: "status",
      header: "Status",
      cell: (row) => (
        <div className="flex flex-wrap items-center gap-1.5">
          <InvoiceStatusBadge status={row.status} />
          {row.is_partially_paid ? <Badge variant="outline">Part payment</Badge> : null}
        </div>
      ),
    },
    {
      key: "total",
      header: "Total",
      cell: (row) => <span className="tabular-nums">{row.total_label}</span>,
    },
    {
      key: "paid",
      header: "Paid",
      cell: (row) => (
        <span className="tabular-nums">{formatMoney(row.amount_paid, row.currency)}</span>
      ),
    },
    {
      key: "balance",
      header: "Balance",
      cell: (row) => {
        const owes = Number(row.balance_amount) > 0;
        return (
          <div className="space-y-0.5">
            <p className={owes ? "font-medium text-destructive tabular-nums" : "tabular-nums"}>
              {row.balance_label}
            </p>
            {owes && row.due_at ? (
              <p className="text-xs text-muted-foreground">Due {formatDate(row.due_at)}</p>
            ) : null}
          </div>
        );
      },
    },
    {
      key: "actions",
      header: "Actions",
      className: "text-right",
      cell: (row) => (
        <div className="flex flex-wrap items-center justify-end gap-2">
          <InvoiceDownloadButton invoiceId={row.id} invoiceNumber={row.number} />
          <InvoiceDetailDialog invoice={row} />
        </div>
      ),
    },
  ];


  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Finance"
        title="Invoices"
        description="What each student owes for their current period. An open invoice keeps the balance visible until it is paid in full."
      />

      {subscription ? (
        <div className="flex flex-wrap items-center gap-2 rounded-md border border-border bg-muted/40 px-3 py-2 text-sm">
          <span className="text-muted-foreground">Showing one subscription&apos;s invoices.</span>
          <Button asChild variant="ghost" size="sm">
            <Link href="/admin/invoices">
              <X className="size-4" aria-hidden />
              Clear filter
            </Link>
          </Button>
        </div>
      ) : null}

      <FilterBar>
        <FilterSearch
          id="invoice-search"
          value={search}
          onChange={setSearch}
          placeholder="Search invoice number or student"
          label="Search invoices"
        />
        <FilterChips
          label="Status"
          value={status}
          options={STATUS_OPTIONS}
          onChange={(value) => {
            setStatus(value as (typeof STATUS_OPTIONS)[number]["value"]);
            setPage(1);
          }}
        />
        <div className="flex flex-wrap items-end gap-2">
          <div className="space-y-1">
            <label htmlFor="invoice-from" className="text-xs text-muted-foreground">
              Issued from
            </label>
            <Input
              id="invoice-from"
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
            <label htmlFor="invoice-to" className="text-xs text-muted-foreground">
              Issued to
            </label>
            <Input
              id="invoice-to"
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

      {isPending ? <LoadingBlock rows={4} label="Loading invoices" /> : null}
      {isError ? (
        <ErrorBlock message="We could not load the invoices." onRetry={() => refetch()} />
      ) : null}

      {data && data.results.length === 0 ? (
        <EmptyBlock
          icon={FileText}
          title="No invoices match"
          description="Invoices are issued when a payment activates a subscription. Try clearing a filter."
        />
      ) : null}

      {data && data.results.length > 0 ? (
        <>
          <DataTable
            columns={columns}
            rows={data.results}
            getRowKey={(row) => row.id}
            caption="Student invoices"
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

