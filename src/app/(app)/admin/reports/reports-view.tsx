"use client";

import {
  CircleDollarSign,
  Download,
  ReceiptText,
  Sparkles,
  Wallet,
} from "lucide-react";
import * as React from "react";

import { FilterBar } from "@/components/console/filter-bar";
import { FilterChips } from "@/components/console/filter-controls";
import { PageHeader } from "@/components/console/page-header";
import { ErrorBlock, LoadingBlock } from "@/components/console/query-state";
import { StatCard } from "@/components/console/stat-card";
import { OutstandingTable } from "@/components/subscriptions/outstanding-table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatMoney } from "@/lib/format";
import { useFinancialSummary } from "@/lib/query/subscriptions";

/** What the payments CSV contains. "Paid" is the default: money that arrived. */
const EXPORT_STATUS_OPTIONS = [
  { value: "paid", label: "Paid only" },
  { value: "pending", label: "Pending" },
  { value: "failed", label: "Failed" },
  { value: "rejected", label: "Rejected" },
  { value: "all", label: "All statuses" },
] as const;

type ExportStatus = (typeof EXPORT_STATUS_OPTIONS)[number]["value"];

function DateFilter({
  id,
  label,
  value,
  onChange,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div className="col-span-1 min-w-0 sm:w-44">
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <Input
        id={id}
        type="date"
        value={value}
        aria-label={label}
        onChange={(event) => onChange(event.target.value)}
      />
    </div>
  );
}

export function ReportsView() {
  const [from, setFrom] = React.useState("");
  const [to, setTo] = React.useState("");
  const [exportStatus, setExportStatus] = React.useState<ExportStatus>("paid");
  const params = {
    date_from: from || undefined,
    date_to: to || undefined,
  };

  const { data, isPending, isError, refetch } = useFinancialSummary(params);

  // Both CSVs are downloaded through `/api/reports/export`, a route handler that
  // streams Django's bytes; the JSON proxy would swallow the file as an envelope.
  const exportHref = (extra: Record<string, string> = {}) => {
    const query = new URLSearchParams(extra);
    if (from) query.set("date_from", from);
    if (to) query.set("date_to", to);
    const suffix = query.toString();
    return `/api/reports/export${suffix ? `?${suffix}` : ""}`;
  };
  const paymentsHref = exportHref(
    exportStatus === "all" ? {} : { status: exportStatus },
  );
  const outstandingHref = exportHref({ kind: "outstanding" });
  const exportLabel =
    EXPORT_STATUS_OPTIONS.find((option) => option.value === exportStatus)?.label.toLowerCase() ??
    exportStatus;

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Finance operations"
        title="Payment reports"
        description="Cash actually collected and money students still owe. Collected totals come from confirmed payments in the period; still-to-collect comes from live balances, so a 60% deposit and its 40% remainder always add up to the full price. The payments CSV lists each payer's name, contact, class, subjects and whether the payment was full or part, and defaults to the rows that were actually paid."
        actions={
          <div className="flex flex-wrap gap-2">
            <Button asChild variant="outline">
              <a href={paymentsHref} download>
                <Download className="size-4" aria-hidden />
                Export {exportLabel} payments CSV
              </a>
            </Button>
            <Button asChild variant="outline">
              <a href={outstandingHref} download>
                <Download className="size-4" aria-hidden />
                Export balances CSV
              </a>
            </Button>
          </div>
        }
      />

      <FilterBar>
        <DateFilter id="report-from" label="From date" value={from} onChange={setFrom} />
        <DateFilter id="report-to" label="To date" value={to} onChange={setTo} />
        <FilterChips
          label="Rows in the payments CSV"
          value={exportStatus}
          options={EXPORT_STATUS_OPTIONS}
          onChange={(value) => setExportStatus(value as ExportStatus)}
        />
      </FilterBar>

      {isPending ? <LoadingBlock rows={3} label="Loading financial summary" /> : null}
      {isError ? (
        <ErrorBlock message="Could not load the financial summary." onRetry={() => refetch()} />
      ) : null}

      {data ? (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
          <StatCard
            label="Cash collected"
            value={formatMoney(data.money.collected_total, data.currency)}
            hint={`${formatMoney(
              data.money.deposit_collected_total,
              data.currency,
            )} up-front · ${formatMoney(
              data.money.balance_collected_total,
              data.currency,
            )} balances`}
            icon={Wallet}
            tone="success"
          />
          <StatCard
            label="Still to collect"
            value={formatMoney(data.money.part_payments.owed_total, data.currency)}
            hint={`${data.money.part_payments.students_owing} student(s) owing`}
            icon={CircleDollarSign}
            tone="warning"
            href="/admin/subscriptions?has_balance=true"
          />
          <StatCard
            label="Expected total"
            value={formatMoney(data.money.expected_total, data.currency)}
            hint="Cash collected plus money still owed"
            icon={Wallet}
          />
          <StatCard
            label="Awaiting confirmation"
            value={formatMoney(data.pending_total, data.currency)}
            hint={`${data.payments.pending} collection(s) not confirmed yet`}
            icon={ReceiptText}
            tone="warning"
          />
          <StatCard
            label="Unmatched settlements"
            value={formatMoney(data.money.unallocated.total, data.currency)}
            hint={`${data.money.unallocated.count} paid row(s) not applied yet`}
            icon={ReceiptText}
            tone="warning"
          />
          <StatCard
            label="Free trials"
            value={data.trials.total}
            hint={`${data.trials.active} running · ${data.trials.converted} converted · ${data.trials.conversion_rate}% conversion`}
            icon={Sparkles}
            href="/admin/subscriptions?status=trialing"
          />
        </div>
      ) : null}

      <section aria-labelledby="students-owing" className="space-y-3">
        <h2 id="students-owing" className="font-heading text-lg font-semibold">
          Students still owing
        </h2>
        <p className="text-sm text-muted-foreground">
          Suspended part-payers stay on this list: their access is paused, but the balance is
          still owed until it is settled or the period ends.
        </p>
        <OutstandingTable params={params} />
      </section>
    </div>
  );
}
