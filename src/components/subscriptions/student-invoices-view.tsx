"use client";

import { FileText } from "lucide-react";
import * as React from "react";

import { FilterBar } from "@/components/console/filter-bar";
import { FilterChips } from "@/components/console/filter-controls";
import { PageHeader } from "@/components/console/page-header";
import { PaginationControls } from "@/components/console/pagination-controls";
import { EmptyBlock, ErrorBlock, LoadingBlock } from "@/components/console/query-state";
import { InvoiceCard } from "@/components/subscriptions/invoice-card";
import { useInvoices } from "@/lib/query/subscriptions";

const STATUS_OPTIONS = [
  { value: "all", label: "All" },
  { value: "open", label: "Balance open" },
  { value: "paid", label: "Paid" },
] as const;

type StatusValue = (typeof STATUS_OPTIONS)[number]["value"];

/**
 * Every invoice the caller has ever been issued.
 *
 * The subscription screen only shows the invoice behind the *current*
 * subscription, so a student could not reach an older receipt at all; this page
 * lists them all, and each card carries its own PDF download.
 */
export function StudentInvoicesView() {
  const [page, setPage] = React.useState(1);
  const [status, setStatus] = React.useState<StatusValue>("all");

  const { data, isPending, isError, refetch } = useInvoices({
    page,
    status: status === "all" ? undefined : status,
  });

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Billing"
        title="Invoices"
        description="Every invoice issued for your subscriptions. Download any of them as a PDF."
      />

      <FilterBar>
        <FilterChips
          label="Invoice status"
          value={status}
          options={STATUS_OPTIONS}
          onChange={(value) => {
            setStatus(value as StatusValue);
            setPage(1);
          }}
        />
      </FilterBar>

      {isPending ? <LoadingBlock rows={3} label="Loading invoices" /> : null}
      {isError ? (
        <ErrorBlock message="We could not load your invoices." onRetry={() => refetch()} />
      ) : null}

      {data && data.results.length === 0 ? (
        <EmptyBlock
          icon={FileText}
          title={status === "all" ? "No invoices yet" : "No invoices match this filter"}
          description={
            status === "all"
              ? "An invoice is issued when you buy or renew a plan."
              : "Try another status to see your other invoices."
          }
        />
      ) : null}

      {data && data.results.length > 0 ? (
        <div className="space-y-4">
          {data.results.map((invoice) => (
            <InvoiceCard key={invoice.id} invoice={invoice} title="Invoice" />
          ))}
          <PaginationControls
            page={data.page}
            numPages={data.num_pages}
            count={data.count}
            onPageChange={setPage}
          />
        </div>
      ) : null}
    </div>
  );
}
