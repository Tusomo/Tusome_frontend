"use client";

import { Info } from "lucide-react";
import * as React from "react";

import { GatewayPaymentDialog } from "@/components/subscriptions/gateway-payment-dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import type { SubscriptionSummary } from "@/lib/api/types";
import { formatMoney } from "@/lib/format";

import {
  PaymentChoice,
  amountForChoice,
  type PaymentChoice as Choice,
} from "./payment-choice";

type SubjectPaymentPromptProps = {
  subscription: SubscriptionSummary;
  /** Overrides the default “first payment” copy for an outstanding balance. */
  description?: string;
  amountOverride?: string;
  label?: string;
};

/**
 * The first payment (or a balance) for a subject subscription. The server has
 * already decided whether a deposit is legal for this cart; the UI only mirrors
 * that decision.
 */
export function SubjectPaymentPrompt({
  subscription,
  description,
  amountOverride,
  label,
}: SubjectPaymentPromptProps) {
  const quoteLike = {
    currency: subscription.effective_currency,
    total_amount: subscription.effective_price,
    deposit_amount: subscription.deposit_amount,
    balance_after_deposit: subscription.balance_after_deposit,
    part_payment_allowed: subscription.part_payment_allowed,
    part_payment_percent: subscription.part_payment_percent,
    balance_grace_days: subscription.balance_grace_days,
    subject_count: subscription.subject_count,
  };
  const [choice, setChoice] = React.useState<Choice>(() =>
    subscription.part_payment_allowed &&
    subscription.deposit_amount !== subscription.effective_price
      ? "deposit"
      : "full",
  );
  const [open, setOpen] = React.useState(false);
  const amount = amountOverride ?? amountForChoice(quoteLike, choice);

  return (
    <>
      <Card className="border-brand-gold/40 bg-brand-gold/5">
        <CardContent className="space-y-4 p-4 text-sm">
          <div className="flex items-start gap-3">
            <Info className="mt-0.5 size-4 shrink-0 text-brand-gold" aria-hidden />
            <div className="space-y-1">
              <p className="font-medium">{label ?? "Payment needed"}</p>
              <p className="text-muted-foreground">
                {description ??
                  `${formatMoney(amount, quoteLike.currency)} for ${subscription.display_name}. Pay by mobile money to activate it; the prompt arrives on the number you enter.`}
              </p>
            </div>
          </div>

          {!amountOverride && subscription.subject_count >= 2 ? (
            <PaymentChoice
              quote={quoteLike}
              value={choice}
              onChange={setChoice}
              idPrefix={`subject-payment-${subscription.id}`}
            />
          ) : null}

          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-muted-foreground">
              Your bank or wallet provider will ask you to approve the prompt.
            </p>
            <Button size="sm" onClick={() => setOpen(true)}>
              Pay {formatMoney(amount, quoteLike.currency)}
            </Button>
          </div>
        </CardContent>
      </Card>

      <GatewayPaymentDialog
        subscriptionId={subscription.id}
        amount={amount}
        currency={quoteLike.currency}
        partPayment={!amountOverride && choice === "deposit"}
        open={open}
        onOpenChange={setOpen}
      />
    </>
  );
}
