"use client";

import Link from "next/link";
import * as React from "react";

import { PaymentStatusBadge } from "@/components/console/status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import type { PaymentSummary } from "@/lib/api/types";
import { formatDateTime, formatMoney } from "@/lib/format";

const METHOD_LABELS: Record<PaymentSummary["method"], string> = {
  mobile_money: "Mobile money",
};

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-2 py-2">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="text-right font-medium">{value}</dd>
    </div>
  );
}

/**
 * Read-only audit trail for one online collection: what the provider was asked
 * for, what it answered and when it settled. Nothing here can change a payment;
 * the webhook and reconciliation are the only writers.
 */
export function PaymentAuditDialog({ payment }: { payment: PaymentSummary }) {
  const [open, setOpen] = React.useState(false);
  const isPending = payment.status === "pending";

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" variant="outline">
          Details
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Payment {payment.reference || payment.id.slice(0, 8)}</DialogTitle>
          <DialogDescription>
            {payment.student.full_name || payment.student.email} · {payment.subscription_plan}
          </DialogDescription>
        </DialogHeader>

        <dl className="divide-y divide-border text-sm">
          <Row label="Amount" value={formatMoney(payment.amount, payment.currency)} />
          <Row label="Purpose" value={<Badge variant="outline">{payment.purpose_label}</Badge>} />
          <Row label="Method" value={METHOD_LABELS[payment.method]} />
          <Row label="Provider" value={payment.provider_label} />
          <Row
            label="Provider reference"
            value={<span className="font-mono text-xs">{payment.provider_reference || "—"}</span>}
          />
          <Row
            label="Provider status"
            value={<span className="font-mono text-xs">{payment.provider_status || "—"}</span>}
          />
          <Row
            label="Wallet"
            value={
              <span className="font-mono text-xs tabular-nums">{payment.phone_number || "—"}</span>
            }
          />
          <Row label="Status" value={<PaymentStatusBadge status={payment.status} />} />
          <Row label="Created" value={formatDateTime(payment.created_at)} />
          <Row label="Paid at" value={payment.paid_at ? formatDateTime(payment.paid_at) : "—"} />
          <Row
            label="Last updated"
            value={payment.updated_at ? formatDateTime(payment.updated_at) : "—"}
          />
        </dl>

        {payment.failure_reason ? (
          <div className="rounded-lg border border-destructive/40 bg-destructive/5 p-3 text-sm text-destructive">
            <p className="mb-1 font-medium">Failure reason</p>
            <p className="whitespace-pre-line">{payment.failure_reason}</p>
          </div>
        ) : null}

        {payment.note ? (
          <div className="rounded-lg border border-border bg-muted/40 p-3 text-sm">
            <p className="mb-1 font-medium">Notes</p>
            <p className="whitespace-pre-line text-muted-foreground">{payment.note}</p>
          </div>
        ) : null}

        <div className="flex flex-wrap items-center justify-between gap-2">
          <Button asChild size="sm" variant="ghost">
            <Link href={`/admin/payments?search=${encodeURIComponent(payment.student.email)}`}>
              Student payment history
            </Link>
          </Button>
          <span className="text-xs text-muted-foreground">
            {isPending
              ? "Waiting for the provider to confirm this collection."
              : "The provider's answer is final; start a new collection to retry."}
          </span>
        </div>
      </DialogContent>
    </Dialog>
  );
}
