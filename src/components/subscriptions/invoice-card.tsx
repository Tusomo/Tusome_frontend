import type { ReactNode } from "react";

import { InvoiceStatusBadge, PaymentStatusBadge } from "@/components/console/status-badge";
import { InvoiceDownloadButton } from "@/components/subscriptions/invoice-download-button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { InvoiceSummary, PaymentSummary } from "@/lib/api/types";
import { formatDate, formatDateTime, formatMoney } from "@/lib/format";

type InvoiceCardProps = {
  invoice: InvoiceSummary;
  /**
   * Payments applied to the subscription, newest first. Omit when the caller
   * does not have them (an invoice detail response does not include payments).
   */
  payments?: PaymentSummary[];
  title?: string;
  /** Optional control rendered beside each payment (for example a receipt). */
  paymentAction?: (payment: PaymentSummary) => ReactNode;
  /** Extra content rendered under the invoice summary. */
  children?: ReactNode;
};

/** One invoice with the amounts still owed and the payments behind it. */
export function InvoiceCard({
  invoice,
  payments,
  title = "Billing history",
  paymentAction,
  children,
}: InvoiceCardProps) {
  const owes = Number(invoice.balance_amount) > 0;

  return (
    <Card>
      <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-3 space-y-0">
        <div className="space-y-1">
          <CardTitle className="text-base">{title}</CardTitle>
          <p className="font-mono text-xs text-muted-foreground">{invoice.number}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <InvoiceStatusBadge status={invoice.status} />
          <InvoiceDownloadButton invoiceId={invoice.id} invoiceNumber={invoice.number} />
        </div>
      </CardHeader>
      <CardContent className="space-y-4 text-sm">
        <div className="grid gap-3 sm:grid-cols-3">
          <div>
            <p className="text-muted-foreground">Invoice total</p>
            <p className="font-medium tabular-nums">{invoice.total_label}</p>
          </div>
          <div>
            <p className="text-muted-foreground">Paid so far</p>
            <p className="font-medium tabular-nums">
              {formatMoney(invoice.amount_paid, invoice.currency)}
            </p>
          </div>
          <div>
            <p className="text-muted-foreground">Balance</p>
            <p className={owes ? "font-medium text-destructive tabular-nums" : "font-medium tabular-nums"}>
              {invoice.balance_label}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-muted-foreground">
          <span>Issued {formatDate(invoice.issued_at)}</span>
          {invoice.due_at ? <span>Balance due {formatDate(invoice.due_at)}</span> : null}
          {invoice.settled_at ? <span>Settled {formatDate(invoice.settled_at)}</span> : null}
          {invoice.is_partially_paid ? <Badge variant="secondary">Part payment</Badge> : null}
        </div>

        {payments === undefined ? null : payments.length > 0 ? (
          <div className="space-y-2 border-t border-border pt-3">
            <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
              Recent payments
            </p>
            <ul className="space-y-2">
              {payments.map((payment) => (
                <li
                  key={payment.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border px-3 py-2"
                >
                  <div className="space-y-0.5">
                    <p className="font-medium tabular-nums">
                      {formatMoney(payment.amount, payment.currency)}
                      <span className="ml-2 text-xs font-normal text-muted-foreground">
                        {payment.purpose_label}
                      </span>
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {formatDateTime(payment.created_at)} · {payment.method_label}
                      {payment.reference ? ` · ${payment.reference}` : ""}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <PaymentStatusBadge status={payment.status} />
                    {paymentAction ? paymentAction(payment) : null}
                  </div>
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <p className="border-t border-border pt-3 text-muted-foreground">
            No payments have been recorded for this invoice yet.
          </p>
        )}

        {children}
      </CardContent>
    </Card>
  );
}
