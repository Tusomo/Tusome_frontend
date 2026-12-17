"use client";

import { CalendarDays, Package, ReceiptText } from "lucide-react";
import type { ReactNode } from "react";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { BillingQuote } from "@/lib/api/types";
import { formatMoney } from "@/lib/format";

type SubjectCartSummaryProps = {
  quote: BillingQuote | null | undefined;
  loading?: boolean;
  title?: string;
  action?: ReactNode;
};

/** The server quote rendered as a readable order summary. */
export function SubjectCartSummary({
  quote,
  loading = false,
  title = "Order summary",
  action,
}: SubjectCartSummaryProps) {
  return (
    <Card className="lg:sticky lg:top-6">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <ReceiptText className="size-4 text-muted-foreground" aria-hidden />
          {title}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4 text-sm">
        {loading ? (
          <div className="space-y-2" aria-live="polite">
            <span className="block h-4 w-2/3 animate-pulse rounded bg-muted" />
            <span className="block h-4 w-1/2 animate-pulse rounded bg-muted" />
            <span className="block h-9 w-full animate-pulse rounded bg-muted" />
          </div>
        ) : quote ? (
          <>
            <p className="flex items-center gap-2 text-muted-foreground">
              <CalendarDays className="size-4 shrink-0" aria-hidden />
              Access for {quote.duration_weeks} week{quote.duration_weeks === 1 ? "" : "s"}
            </p>

            <ul className="space-y-2" aria-label="Selected subjects">
              {quote.subjects.map((subject) => (
                <li key={subject.id} className="flex items-start justify-between gap-3">
                  <span className="min-w-0">
                    <span className="block truncate font-medium">{subject.name}</span>
                    <span className="text-xs text-muted-foreground">{subject.code}</span>
                  </span>
                  <span className="shrink-0 text-xs text-muted-foreground">Included</span>
                </li>
              ))}
            </ul>

            <div className="flex items-center justify-between gap-3 rounded-lg border border-primary/30 bg-primary/5 p-3">
              <span className="flex min-w-0 items-center gap-2 font-medium">
                <Package className="size-4 shrink-0 text-primary" aria-hidden />
                <span className="truncate">
                  Package price for {quote.package.subject_count} subject
                  {quote.package.subject_count === 1 ? "" : "s"}
                </span>
              </span>
              <span className="shrink-0 font-semibold tabular-nums">
                {formatMoney(quote.package.price_amount ?? quote.total_amount, quote.currency)}
              </span>
            </div>

            <div className="flex items-center justify-between border-t border-border pt-3">
              <span className="font-medium">Total</span>
              <span className="font-heading text-xl font-bold tabular-nums">
                {formatMoney(quote.total_amount, quote.currency)}
              </span>
            </div>

            {quote.part_payment_allowed ? (
              <div className="space-y-1 rounded-lg border border-brand-gold/40 bg-brand-gold/5 p-3 text-xs text-muted-foreground">
                <p className="font-medium text-foreground">Part payment available</p>
                <p>
                  Pay {formatMoney(quote.deposit_amount, quote.currency)} now and the{" "}
                  {formatMoney(quote.balance_after_deposit, quote.currency)} balance within{" "}
                  {quote.balance_grace_days} day
                  {quote.balance_grace_days === 1 ? "" : "s"} of activation.
                </p>
              </div>
            ) : quote.subject_count === 1 ? (
              <p className="text-xs text-muted-foreground">
                A single subject is paid in full. Choose two or more subjects to unlock part
                payment.
              </p>
            ) : (
              <p className="text-xs text-muted-foreground">
                This cart is paid in full. Part payment is currently switched off.
              </p>
            )}

            {quote.subject_count >= 2 && quote.part_payment_allowed ? (
              <Badge variant="outline" className="w-fit border-brand-gold/40">
                Deposit option
              </Badge>
            ) : null}
          </>
        ) : (
          <p className="text-muted-foreground">
            Choose a cart size that has a package to see its total.
          </p>
        )}

        {action ? <div className="border-t border-border pt-4">{action}</div> : null}
      </CardContent>
    </Card>
  );
}
