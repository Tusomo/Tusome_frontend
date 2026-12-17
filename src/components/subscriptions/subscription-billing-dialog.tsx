"use client";

import { CreditCard, Wallet } from "lucide-react";
import * as React from "react";

import { SubscriptionAccessBadge, SubscriptionStatusBadge } from "@/components/console/status-badge";
import { GatewayPaymentDialog } from "@/components/subscriptions/gateway-payment-dialog";
import { PaymentChoice, amountForChoice, type PaymentChoice as Choice } from "./payment-choice";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import type { SubscriptionSummary } from "@/lib/api/types";
import { formatDate, formatMoney } from "@/lib/format";

/** A subscription that has ended cannot be collected against. */
const COLLECTABLE_STATUSES = new Set(["pending_payment", "trialing", "active"]);

/**
 * Collect money for one subscription straight from the console.
 *
 * An existing balance is collected exactly; otherwise the administrator picks
 * the deposit or the full price. The gateway still decides the final amount,
 * so a stale screen cannot collect the wrong sum.
 */
export function SubscriptionBillingDialog({ subscription }: { subscription: SubscriptionSummary }) {
  const [open, setOpen] = React.useState(false);
  const [gatewayOpen, setGatewayOpen] = React.useState(false);
  /** A legacy plan change is collected at the target plan's full price. */
  const targetPlan = subscription.pending_plan;
  const displayName = targetPlan?.name ?? subscription.display_name;
  const currency = targetPlan?.currency ?? subscription.effective_currency;
  const total = targetPlan?.price_amount ?? subscription.effective_price;
  const pendingChange = subscription.pending_plan !== null;
  const quoteLike = {
    currency,
    total_amount: total,
    deposit_amount: subscription.deposit_amount,
    balance_after_deposit: subscription.balance_after_deposit,
    part_payment_allowed: subscription.part_payment_allowed && !targetPlan,
    part_payment_percent: subscription.part_payment_percent,
    balance_grace_days: subscription.balance_grace_days,
    subject_count: subscription.subject_count,
  };
  const [choice, setChoice] = React.useState<Choice>(() =>
    subscription.part_payment_allowed && !targetPlan ? "deposit" : "full",
  );
  const owesBalance = Number(subscription.outstanding_balance) > 0;
  const ended = !COLLECTABLE_STATUSES.has(subscription.status);
  const partPayment = !pendingChange && !owesBalance && choice === "deposit";
  const amount = pendingChange
    ? total
    : owesBalance
      ? subscription.outstanding_balance
      : amountForChoice(quoteLike, choice);
  const canCollect = !ended && Number(amount) > 0;

  function handleOpenChange(next: boolean) {
    setOpen(next);
    if (next) {
      setChoice(subscription.part_payment_allowed && !targetPlan ? "deposit" : "full");
    }
  }

  return (
    <>
      <Dialog open={open} onOpenChange={handleOpenChange}>
        <DialogTrigger asChild>
          <Button variant="outline" size="sm" disabled={!canCollect}>
            <Wallet className="size-4" aria-hidden />
            {ended ? "Ended" : canCollect ? "Collect" : "No charge"}
          </Button>
        </DialogTrigger>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Collect a mobile money payment</DialogTitle>
            <DialogDescription>
              Send the prompt to the wallet that will pay. The subscription updates as soon as
              the provider confirms the collection.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 text-sm">
            <div className="flex flex-wrap items-start justify-between gap-2 rounded-md border border-border bg-muted/40 px-3 py-2">
              <div className="space-y-0.5">
                <p className="font-medium">
                  {subscription.user.full_name || subscription.user.email}
                </p>
                <p className="text-xs text-muted-foreground">
                  {displayName} · {subscription.user.email}
                  {pendingChange && subscription.plan
                    ? ` · change from ${subscription.plan.name}`
                    : ""}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <SubscriptionStatusBadge status={subscription.status} />
                {subscription.is_live ? (
                  <SubscriptionAccessBadge status={subscription.access_status} />
                ) : null}
              </div>
            </div>

            {pendingChange ? (
              <p className="rounded-md border border-brand-gold/40 bg-brand-gold/5 px-3 py-2 text-muted-foreground">
                This student requested a change to {targetPlan?.name ?? displayName}. A plan
                change is collected in full:{" "}
                <span className="font-medium text-foreground tabular-nums">
                  {formatMoney(total, currency)}
                </span>
                .
              </p>
            ) : owesBalance ? (
              <div className="rounded-md border border-brand-gold/40 bg-brand-gold/5 px-3 py-2">
                <p className="flex items-center gap-1.5 font-medium">
                  <CreditCard className="size-4" aria-hidden />
                  Outstanding balance
                </p>
                <p className="mt-1 text-muted-foreground">
                  Collect exactly{" "}
                  <span className="font-medium text-foreground tabular-nums">
                    {formatMoney(subscription.outstanding_balance, currency)}
                  </span>
                  {subscription.balance_due_at
                    ? ` before ${formatDate(subscription.balance_due_at)}`
                    : ""}
                  . Settling it restores access immediately.
                </p>
              </div>
            ) : (
              <PaymentChoice
                quote={quoteLike}
                value={choice}
                onChange={setChoice}
                idPrefix={`billing-${subscription.id}`}
              />
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3">
              <p className="text-muted-foreground">
                Amount to collect{" "}
                <span className="font-medium text-foreground tabular-nums">
                  {formatMoney(amount, currency)}
                </span>
              </p>
              <div className="flex flex-wrap gap-2">
                <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                  Cancel
                </Button>
                <Button
                  type="button"
                  onClick={() => {
                    setOpen(false);
                    setGatewayOpen(true);
                  }}
                >
                  Open payment prompt
                </Button>
              </div>
            </div>

            {subscription.is_live ? (
              <p className="text-xs text-muted-foreground">
                Current period ends {formatDate(subscription.current_period_end)}.
              </p>
            ) : null}
          </div>
        </DialogContent>
      </Dialog>

      <GatewayPaymentDialog
        subscriptionId={subscription.id}
        amount={amount}
        currency={currency}
        partPayment={partPayment}
        open={gatewayOpen}
        onOpenChange={setGatewayOpen}
      />
    </>
  );
}

