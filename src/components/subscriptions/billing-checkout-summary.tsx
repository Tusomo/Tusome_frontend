"use client";

import { FormError } from "@/components/forms/form-error";
import { FormField } from "@/components/forms/form-field";
import { SubmitButton } from "@/components/forms/submit-button";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import type { BillingQuote } from "@/lib/api/types";
import { formatMoney } from "@/lib/format";

import { PaymentChoice, amountForChoice, type PaymentChoice as Choice } from "./payment-choice";

type BillingCheckoutSummaryProps = {
  quote: BillingQuote;
  choice: Choice;
  onChoiceChange: (choice: Choice) => void;
  phone: string;
  onPhoneChange: (value: string) => void;
  phoneError?: string;
  error?: string | null;
  pending?: boolean;
  requiresPayment: boolean;
  onSubmit: () => void;
  onCancel?: () => void;
  submitLabel?: string;
  idPrefix?: string;
};

/**
 * The money step for a subject cart. It displays the server quote and only
 * collects the wallet number; the amount itself is never submitted.
 */
export function BillingCheckoutSummary({
  quote,
  choice,
  onChoiceChange,
  phone,
  onPhoneChange,
  phoneError,
  error,
  pending = false,
  requiresPayment,
  onSubmit,
  onCancel,
  submitLabel,
  idPrefix = "subject-checkout",
}: BillingCheckoutSummaryProps) {
  const amount = amountForChoice(quote, choice);

  return (
    <form
      className="space-y-4"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit();
      }}
    >
      <FormError message={error ?? undefined} title="Could not continue" />

      {requiresPayment ? (
        <>
          <PaymentChoice
            quote={quote}
            value={choice}
            onChange={onChoiceChange}
            disabled={pending}
            idPrefix={idPrefix}
          />
          {!quote.gateway_available ? (
            <Alert variant="destructive">
              <AlertTitle>Online payments are unavailable</AlertTitle>
              <AlertDescription>
                The mobile money gateway is switched off right now, so this subscription
                cannot be paid for yet. Please try again later or contact support.
              </AlertDescription>
            </Alert>
          ) : (
            <FormField
              id={`${idPrefix}-phone`}
              label="Mobile money number"
              description="The wallet that receives the payment prompt."
              inputMode="tel"
              autoComplete="tel"
              value={phone}
              error={phoneError}
              disabled={pending}
              onChange={(event) => onPhoneChange(event.target.value)}
            />
          )}
        </>
      ) : (
        <p className="rounded-lg border border-border bg-muted/40 p-3 text-sm text-muted-foreground">
          This cart starts without a payment. No mobile money prompt will be sent.
        </p>
      )}

      <div className="flex flex-wrap justify-end gap-2">
        {onCancel ? (
          <Button type="button" variant="outline" onClick={onCancel} disabled={pending}>
            Cancel
          </Button>
        ) : null}
        <SubmitButton pending={pending} disabled={requiresPayment && !quote.gateway_available}>
          {submitLabel ??
            (requiresPayment
              ? `Pay ${formatMoney(amount, quote.currency)}`
              : "Start subscription")}
        </SubmitButton>
      </div>
    </form>
  );
}
