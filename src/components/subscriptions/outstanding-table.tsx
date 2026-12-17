"use client";

import { DataTable, type Column } from "@/components/console/data-table";
import { ErrorBlock, LoadingBlock } from "@/components/console/query-state";
import { SubscriptionAccessBadge } from "@/components/console/status-badge";
import type { PartPaymentRow } from "@/lib/api/types";
import { formatDate, formatMoney } from "@/lib/format";
import type { ListParams } from "@/lib/query/keys";
import { useOutstandingReport } from "@/lib/query/subscriptions";

const COLUMNS: Column<PartPaymentRow>[] = [
  {
    key: "student",
    header: "Student",
    cell: (row) => (
      <div className="space-y-0.5">
        <p className="font-medium">{row.student}</p>
        <p className="text-xs text-muted-foreground">{row.email}</p>
      </div>
    ),
  },
  {
    key: "subscription",
    header: "Subscription",
    cell: (row) => (
      <div className="space-y-0.5">
        <p>{row.subscription}</p>
        <p className="text-xs text-muted-foreground">
          {row.invoice_number ? `Invoice ${row.invoice_number}` : "No invoice issued"}
        </p>
      </div>
    ),
  },
  {
    key: "paid",
    header: "Paid",
    cell: (row) => (
      <div className="space-y-0.5">
        <p className="tabular-nums">{formatMoney(row.amount_paid, row.currency)}</p>
        <p className="text-xs text-muted-foreground">
          of {formatMoney(row.total_amount, row.currency)}
        </p>
      </div>
    ),
  },
  {
    key: "owing",
    header: "Still owing",
    className: "text-right",
    cell: (row) => (
      <p className="font-medium text-destructive tabular-nums">
        {formatMoney(row.outstanding_balance, row.currency)}
      </p>
    ),
  },
  {
    key: "due",
    header: "Due",
    cell: (row) =>
      row.due_at ? (
        <div className="space-y-0.5">
          <p>{formatDate(row.due_at)}</p>
          {row.overdue_days > 0 ? (
            <p className="text-xs text-destructive">{row.overdue_days} day(s) overdue</p>
          ) : null}
        </div>
      ) : (
        <p className="text-muted-foreground">—</p>
      ),
  },
  {
    key: "access",
    header: "Access",
    cell: (row) => <SubscriptionAccessBadge status={row.access_status} />,
  },
];

/** One row per student still owing money; suspended part-payers stay listed. */
export function OutstandingTable({ params = {} }: { params?: ListParams }) {
  const { data, isPending, isError, refetch } = useOutstandingReport(params);

  if (isPending) {
    return <LoadingBlock rows={3} label="Loading outstanding balances" />;
  }
  if (isError || !data) {
    return (
      <ErrorBlock
        message="Could not load the outstanding balances."
        onRetry={() => void refetch()}
      />
    );
  }
  if (data.rows.length === 0) {
    return (
      <p className="rounded-xl border border-border p-4 text-sm text-muted-foreground">
        No student owes a balance for this period.
      </p>
    );
  }
  return (
    <div className="space-y-3">
      <p className="text-sm tabular-nums">
        {formatMoney(data.totals.owed_total, data.currency)} outstanding across{" "}
        {data.totals.students_owing} student(s);{" "}
        {formatMoney(data.totals.collected_total, data.currency)} already collected.
      </p>
      <DataTable
        columns={COLUMNS}
        rows={data.rows}
        getRowKey={(row) => `${row.subscription_id}-${row.invoice_number}`}
        caption="Students with an outstanding subscription balance"
      />
    </div>
  );
}
