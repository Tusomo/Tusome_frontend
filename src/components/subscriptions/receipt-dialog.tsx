"use client";

import { ErrorBlock, LoadingBlock } from "@/components/console/query-state";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { formatDate, formatMoney } from "@/lib/format";
import { usePaymentReceipt } from "@/lib/query/subscriptions";

type ReceiptDialogProps = {
  paymentId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

/** Printable proof of payment; the server only issues one once a payment is paid. */
export function ReceiptDialog({ paymentId, open, onOpenChange }: ReceiptDialogProps) {
  const receipt = usePaymentReceipt(paymentId, open);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Payment receipt</DialogTitle>
          <DialogDescription>
            Proof of payment issued when the money was confirmed.
          </DialogDescription>
        </DialogHeader>

        {receipt.isPending ? <LoadingBlock rows={3} label="Loading the receipt" /> : null}
        {receipt.isError ? (
          <ErrorBlock
            message="We could not load this receipt."
            onRetry={() => void receipt.refetch()}
          />
        ) : null}

        {receipt.data ? (
          <dl className="space-y-2 text-sm">
            <div className="flex justify-between gap-4">
              <dt className="text-muted-foreground">Receipt</dt>
              <dd className="font-medium tabular-nums">{receipt.data.receipt_number}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-muted-foreground">Issued</dt>
              <dd className="font-medium">{formatDate(receipt.data.issued_at)}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-muted-foreground">Student</dt>
              <dd className="font-medium">{receipt.data.student.name}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-muted-foreground">Plan</dt>
              <dd className="font-medium">{receipt.data.plan.name}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-muted-foreground">Amount</dt>
              <dd className="font-medium tabular-nums">
                {formatMoney(receipt.data.amount, receipt.data.currency)}
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-muted-foreground">Method</dt>
              <dd className="font-medium">
                {receipt.data.method_label} · {receipt.data.provider_label}
              </dd>
            </div>
            {receipt.data.provider_reference ? (
              <div className="flex justify-between gap-4">
                <dt className="text-muted-foreground">Provider reference</dt>
                <dd className="font-medium tabular-nums">{receipt.data.provider_reference}</dd>
              </div>
            ) : null}
            <div className="flex justify-between gap-4">
              <dt className="text-muted-foreground">Status</dt>
              <dd className="font-medium">{receipt.data.status_label}</dd>
            </div>
          </dl>
        ) : null}

        <div className="flex justify-end">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Close
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
