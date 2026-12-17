"use client";

import { Eye } from "lucide-react";
import * as React from "react";

import { ErrorBlock, LoadingBlock } from "@/components/console/query-state";
import { InvoiceCard } from "@/components/subscriptions/invoice-card";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import type { InvoiceSummary } from "@/lib/api/types";
import { useInvoice } from "@/lib/query/subscriptions";

/** Loads one invoice only when the console opens it. */
export function InvoiceDetailDialog({ invoice }: { invoice: InvoiceSummary }) {
  const [open, setOpen] = React.useState(false);
  const detail = useInvoice(open ? invoice.id : null);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          <Eye className="size-4" aria-hidden />
          View
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Invoice {invoice.number}</DialogTitle>
          <DialogDescription>{invoice.student.email}</DialogDescription>
        </DialogHeader>

        {detail.isPending ? <LoadingBlock rows={3} label="Loading the invoice" /> : null}
        {detail.isError ? (
          <ErrorBlock
            message="We could not load this invoice."
            onRetry={() => void detail.refetch()}
          />
        ) : null}

        {detail.data ? (
          <InvoiceCard invoice={detail.data} title={detail.data.subscription_plan}>
            {detail.data.note ? (
              <p className="border-t border-border pt-3 text-muted-foreground">
                <span className="font-medium text-foreground">Note: </span>
                {detail.data.note}
              </p>
            ) : null}
            <p className="text-xs text-muted-foreground">
              {detail.data.issued_by
                ? `Issued by ${detail.data.issued_by}.`
                : "Issued automatically by the billing service."}
            </p>
          </InvoiceCard>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
