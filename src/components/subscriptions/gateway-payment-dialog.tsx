"use client";

import { useQueryClient } from "@tanstack/react-query";
import { RefreshCw } from "lucide-react";
import * as React from "react";
import { toast } from "sonner";

import { LoadingBlock } from "@/components/console/query-state";
import { FormError } from "@/components/forms/form-error";
import { FormField } from "@/components/forms/form-field";
import { ReceiptDialog } from "@/components/subscriptions/receipt-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { describeError } from "@/lib/api/client";
import type { GatewayInstruction } from "@/lib/api/types";
import { formatMoney, formatPhone } from "@/lib/format";
import { queryKeys } from "@/lib/query/keys";
import {
  useInitiateGatewayPayment,
  usePaymentStatus,
  useRefreshGatewayPayment,
} from "@/lib/query/subscriptions";
import { isValidWalletNumber } from "@/lib/validation/subscriptions";

type GatewayPaymentDialogProps = {
  subscriptionId: string;
  /** Wallet that receives the mobile money prompt. */
  phoneNumber?: string;
  /** Plan price, shown before the prompt is requested. */
  amount?: string;
  currency?: string;
  /**
   * Collect as soon as the dialog opens because the caller already confirmed
   * the wallet and amount (the onboarding / checkout flow). The student's
   * "Pay …" click is then the only step needed to trigger the prompt.
   */
  autoStart?: boolean;
  /** Collect the configured deposit instead of the full plan price. */
  partPayment?: boolean;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

/**
 * Starts one mobile money collection when the student confirms the wallet and
 * amount, then polls it every two seconds until the provider answers. Closing
 * the dialog leaves the payment pending; the subscription page keeps polling
 * and can also refresh on demand.
 */
export function GatewayPaymentDialog({
  subscriptionId,
  phoneNumber = "",
  amount = "",
  currency = "",
  autoStart = false,
  partPayment = false,
  open,
  onOpenChange,
}: GatewayPaymentDialogProps) {
  const queryClient = useQueryClient();
  const initiate = useInitiateGatewayPayment();
  const [instruction, setInstruction] = React.useState<GatewayInstruction | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [wallet, setWallet] = React.useState(phoneNumber);
  const [walletError, setWalletError] = React.useState<string | null>(null);
  const [receiptOpen, setReceiptOpen] = React.useState(false);
  const { mutate } = initiate;

  /** One collection attempt; callers clear any stale error before starting. */
  const startAttempt = React.useCallback(
    (walletNumber: string) => {
      mutate(
        {
          subscription: subscriptionId,
          method: "mobile_money",
          phone_number: walletNumber,
          part_payment: partPayment,
        },
        {
          onSuccess: (data) => setInstruction(data),
          onError: (reason) =>
            setError(describeError(reason, "The online payment could not be started.")),
        },
      );
    },
    [mutate, subscriptionId, partPayment],
  );

  /** Validate the wallet, then ask the provider to send the prompt. */
  function startPayment() {
    const value = wallet.trim();
    if (!value) {
      setWalletError("Enter the number that will receive the payment prompt.");
      return;
    }
    if (!isValidWalletNumber(value)) {
      setWalletError("Enter a valid mobile money number, e.g. 0772 123 456.");
      return;
    }
    setWalletError(null);
    setError(null);
    startAttempt(value);
  }

  const confirmedWallet = phoneNumber.trim();
  /** The caller confirmed the wallet, so collection begins on open. */
  const autoCollecting =
    autoStart && !instruction && !error && isValidWalletNumber(confirmedWallet);
  const autoStarted = React.useRef(false);

  /** Fire exactly one collection per opening when ``autoStart`` is set. */
  React.useEffect(() => {
    if (!open) {
      autoStarted.current = false;
      return;
    }
    if (!autoCollecting || autoStarted.current) return;
    autoStarted.current = true;
    startAttempt(confirmedWallet);
  }, [open, autoCollecting, confirmedWallet, startAttempt]);

  /** Every close path clears the attempt so the next purchase starts fresh. */
  function handleOpenChange(next: boolean) {
    if (!next) {
      setInstruction(null);
      setError(null);
      setWallet(phoneNumber);
      setWalletError(null);
      setReceiptOpen(false);
    }
    onOpenChange(next);
  }

  const paymentId = instruction?.payment.id ?? null;
  const statusQuery = usePaymentStatus(paymentId, open);
  const refresh = useRefreshGatewayPayment(paymentId ?? "");

  const status = statusQuery.data?.status ?? instruction?.payment.status ?? null;
  const statusLabel = statusQuery.data?.status_label ?? instruction?.payment.status_label ?? "";
  const failureReason = statusQuery.data?.failure_reason ?? instruction?.payment.failure_reason ?? "";
  const amountLabel = statusQuery.data?.amount_label
    ? statusQuery.data.amount_label
    : instruction
      ? formatMoney(instruction.payment.amount, instruction.payment.currency)
      : amount && currency
        ? formatMoney(amount, currency)
        : "";
  const isPending = status === "pending";
  const isPaid = status === "paid";
  const isTerminalFailure = status === "failed" || status === "rejected";

  const previousStatus = React.useRef<string | null>(null);
  React.useEffect(() => {
    if (!status || status === previousStatus.current) return;
    previousStatus.current = status;
    if (status === "paid") {
      toast.success("Payment successful. The subscription is now active.");
    } else if (status === "failed" || status === "rejected") {
      toast.error(failureReason || "The payment did not go through.");
    }
  }, [status, failureReason]);

  const description = isPaid
    ? "The provider confirmed the payment. The subscription is up to date."
    : error
      ? "The provider did not accept the request. Please try again."
      : instruction
        ? "Approve the prompt on the wallet holder's phone. This screen checks the status every two seconds."
        : initiate.isPending || autoCollecting
          ? "Sending the payment prompt to the wallet."
          : "Check the amount and wallet number, then send the prompt.";

  React.useEffect(() => {
    if (!status || status === "pending") return;
    void queryClient.invalidateQueries({ queryKey: queryKeys.mySubscription });
    void queryClient.invalidateQueries({ queryKey: queryKeys.dashboard });
    void queryClient.invalidateQueries({ queryKey: ["subscriptions"] });
    void queryClient.invalidateQueries({ queryKey: ["subscription"] });
    void queryClient.invalidateQueries({ queryKey: ["invoices"] });
    void queryClient.invalidateQueries({ queryKey: ["invoice"] });
    void queryClient.invalidateQueries({ queryKey: ["payments"] });
  }, [status, queryClient]);

  return (
    <>
      <Dialog open={open} onOpenChange={handleOpenChange}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Complete the mobile money payment</DialogTitle>
            <DialogDescription>{description}</DialogDescription>
          </DialogHeader>

          {initiate.isPending || autoCollecting ? (
            <LoadingBlock rows={2} label="Starting the payment" />
          ) : null}

          {error && !instruction ? (
            <>
              <FormError message={error} title="Payment could not start" />
              <div className="flex flex-wrap justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => handleOpenChange(false)}>
                  Close
                </Button>
                <Button type="button" onClick={startPayment} disabled={initiate.isPending}>
                  <RefreshCw className="size-4" aria-hidden />
                  Try again
                </Button>
              </div>
            </>
          ) : null}

          {!instruction && !error && !initiate.isPending && !autoCollecting ? (
            <div className="space-y-3 text-sm">
              {phoneNumber ? (
                <div className="flex items-start justify-between gap-3 rounded-md border border-border bg-muted/40 px-3 py-2">
                  <div className="space-y-0.5">
                    <p className="text-muted-foreground">Wallet number</p>
                    <p className="font-medium tabular-nums">{formatPhone(phoneNumber)}</p>
                  </div>
                  {amountLabel ? (
                    <div className="space-y-0.5 text-right">
                      <p className="text-muted-foreground">Amount</p>
                      <p className="font-medium tabular-nums">{amountLabel}</p>
                    </div>
                  ) : null}
                </div>
              ) : (
                <FormField
                  id="gateway-wallet"
                  label="Mobile money number"
                  description="The wallet that receives the payment prompt."
                  inputMode="tel"
                  autoComplete="tel"
                  value={wallet}
                  placeholder="0772 123 456"
                  error={walletError ?? undefined}
                  onChange={(event) => {
                    setWallet(event.target.value);
                    setWalletError(null);
                  }}
                />
              )}
              {!phoneNumber && amountLabel ? (
                <p className="flex items-center justify-between gap-2">
                  <span className="text-muted-foreground">Amount</span>
                  <span className="font-medium tabular-nums">{amountLabel}</span>
                </p>
              ) : null}
              <p className="text-muted-foreground">
                Confirm to send a mobile money request to this number. Approve it on the wallet
                holder&apos;s phone to activate the plan.
              </p>
              <div className="flex flex-wrap justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => handleOpenChange(false)}>
                  Cancel
                </Button>
                <Button type="button" onClick={startPayment}>
                  Confirm &amp; pay
                </Button>
              </div>
            </div>
          ) : null}

          {instruction ? (
            <div className="space-y-3 text-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-medium tabular-nums">{amountLabel}</span>
                <Badge
                  variant={isPaid ? "default" : isTerminalFailure ? "destructive" : "outline"}
                >
                  {statusLabel || "Pending"}
                </Badge>
              </div>

              {instruction.provider_reference ? (
                <p className="text-muted-foreground">
                  Provider reference{" "}
                  <span className="font-medium text-foreground tabular-nums">
                    {instruction.provider_reference}
                  </span>
                </p>
              ) : null}

              {isTerminalFailure ? (
                <p className="rounded-md border border-destructive/40 bg-destructive/5 px-3 py-2 text-destructive">
                  {failureReason || "The provider did not complete this payment."}
                </p>
              ) : null}

              {isPaid ? (
                <p className="rounded-md border border-border bg-muted/40 px-3 py-2 text-muted-foreground">
                  Receipt{" "}
                  <span className="font-medium text-foreground tabular-nums">
                    {statusQuery.data?.receipt_number || instruction.payment.receipt_number || "—"}
                  </span>
                </p>
              ) : null}

              {refresh.isError ? (
                <p className="text-destructive">
                  {describeError(refresh.error, "We could not reach the payment provider.")}
                </p>
              ) : null}

              <div className="flex flex-wrap justify-end gap-2">
                {isPending ? (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => refresh.mutate()}
                    disabled={refresh.isPending}
                  >
                    <RefreshCw className="size-4" aria-hidden />
                    {refresh.isPending ? "Checking…" : "Check status"}
                  </Button>
                ) : null}
                {isPaid ? (
                  <Button type="button" onClick={() => setReceiptOpen(true)}>
                    View receipt
                  </Button>
                ) : null}
                <Button type="button" variant="outline" onClick={() => handleOpenChange(false)}>
                  Close
                </Button>
              </div>
            </div>
          ) : null}
        </DialogContent>
      </Dialog>

      {paymentId ? (
        <ReceiptDialog paymentId={paymentId} open={receiptOpen} onOpenChange={setReceiptOpen} />
      ) : null}
    </>
  );
}

