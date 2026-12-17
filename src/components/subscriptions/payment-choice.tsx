"use client";

import { Badge } from "@/components/ui/badge";
import type { BillingQuote } from "@/lib/api/types";
import { formatMoney } from "@/lib/format";
import { cn } from "@/lib/utils";

export type PaymentChoice = "deposit" | "full";

type PaymentChoiceProps = {
  quote: Pick<
    BillingQuote,
    | "currency"
    | "total_amount"
    | "deposit_amount"
    | "balance_after_deposit"
    | "part_payment_allowed"
    | "part_payment_percent"
    | "balance_grace_days"
    | "subject_count"
  >;
  value: PaymentChoice;
  onChange: (value: PaymentChoice) => void;
  disabled?: boolean;
  idPrefix?: string;
};

/** Deposit or full price, using the amounts the server calculated for the cart. */
export function PaymentChoice({
  quote,
  value,
  onChange,
  disabled = false,
  idPrefix = "subject-payment",
}: PaymentChoiceProps) {
  const depositAvailable =
    quote.part_payment_allowed &&
    Number(quote.deposit_amount) > 0 &&
    quote.deposit_amount !== quote.total_amount;

  return (
    <fieldset className="space-y-2" disabled={disabled}>
      <legend className="text-sm font-medium">How much do you want to pay now?</legend>
      <div className="grid gap-2 sm:grid-cols-2">
        <label
          htmlFor={`${idPrefix}-deposit`}
          className={cn(
            "flex cursor-pointer flex-col gap-1 rounded-lg border border-border p-3 text-sm transition-colors",
            value === "deposit" && depositAvailable && "border-primary bg-primary/5",
            !depositAvailable && "cursor-not-allowed opacity-60",
            disabled && "cursor-not-allowed",
          )}
        >
          <span className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-2 font-medium">
              <input
                id={`${idPrefix}-deposit`}
                type="radio"
                name={idPrefix}
                value="deposit"
                checked={value === "deposit" && depositAvailable}
                disabled={!depositAvailable || disabled}
                onChange={() => onChange("deposit")}
                className="size-4 accent-primary"
              />
              Pay a deposit
            </span>
            <span className="tabular-nums">
              {formatMoney(quote.deposit_amount, quote.currency)}
            </span>
          </span>
          <span className="text-xs text-muted-foreground">
            {depositAvailable
              ? `${quote.part_payment_percent}% now, then ${formatMoney(
                  quote.balance_after_deposit,
                  quote.currency,
                )} within ${quote.balance_grace_days} day${
                  quote.balance_grace_days === 1 ? "" : "s"
                }.`
              : quote.subject_count < 2
                ? "Choose two or more subjects to pay a deposit."
                : "Part payment is switched off for this cart."}
          </span>
        </label>

        <label
          htmlFor={`${idPrefix}-full`}
          className={cn(
            "flex cursor-pointer flex-col gap-1 rounded-lg border border-border p-3 text-sm transition-colors",
            (!depositAvailable || value === "full") && "border-primary bg-primary/5",
            disabled && "cursor-not-allowed",
          )}
        >
          <span className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-2 font-medium">
              <input
                id={`${idPrefix}-full`}
                type="radio"
                name={idPrefix}
                value="full"
                checked={!depositAvailable || value === "full"}
                disabled={disabled}
                onChange={() => onChange("full")}
                className="size-4 accent-primary"
              />
              Pay in full
            </span>
            <span className="tabular-nums">
              {formatMoney(quote.total_amount, quote.currency)}
            </span>
          </span>
          <span className="flex items-center gap-2 text-xs text-muted-foreground">
            No balance to track.
            <Badge variant="outline">Simplest</Badge>
          </span>
        </label>
      </div>
    </fieldset>
  );
}

export function defaultPaymentChoice(quote: BillingQuote | null | undefined): PaymentChoice {
  if (!quote?.part_payment_allowed) return "full";
  const deposit = Number(quote.deposit_amount);
  return deposit > 0 && quote.deposit_amount !== quote.total_amount ? "deposit" : "full";
}

export function amountForChoice(
  quote: Pick<BillingQuote, "deposit_amount" | "total_amount">,
  choice: PaymentChoice,
): string {
  return choice === "deposit" ? quote.deposit_amount : quote.total_amount;
}
