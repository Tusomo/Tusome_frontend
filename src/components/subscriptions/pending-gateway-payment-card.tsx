"use client";

import { useQueryClient } from "@tanstack/react-query";
import { Info, Receipt } from "lucide-react";
import * as React from "react";
import { toast } from "sonner";

import { GatewayPaymentDialog } from "@/components/subscriptions/gateway-payment-dialog";
import { ReceiptDialog } from "@/components/subscriptions/receipt-dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { describeError } from "@/lib/api/client";
import type { PaymentDetail } from "@/lib/api/types";
import { formatMoney } from "@/lib/format";
import { queryKeys } from "@/lib/query/keys";
import { usePaymentStatus, useRefreshGatewayPayment } from "@/lib/query/subscriptions";

/** Opens the printable receipt for one confirmed payment. */
export function ReceiptButton({ paymentId }: { paymentId: string }) {
  const [open, setOpen] = React.useState(false);
  return (
    <>
      <Button variant="outline" size="sm" onClick={() => setOpen(true)}>
        <Receipt className="size-4" aria-hidden />
        View receipt
      </Button>
      <ReceiptDialog paymentId={paymentId} open={open} onOpenChange={setOpen} />
    </>
  );
}

/**
 * A gateway collection the provider has not confirmed yet.
 *
 * The status endpoint asks MarzPay about the collection on our behalf, so this
 * card settles even when no webhook arrives: a paid collection replaces the card
 * with the live plan, and a refused one shows the reason and lets the student
 * try again.
 */
export function PendingGatewayPaymentCard({
  payment,
  followSettlement = true,
}: {
  payment: PaymentDetail;
  /**
   * Toast the outcome and refresh the page data once the provider settles.
   * Checkout turns this off: it renders the receipt itself, so the pending
   * payment has to stay in cache until the student leaves that page.
   */
  followSettlement?: boolean;
}) {
  const queryClient = useQueryClient();
  const statusQuery = usePaymentStatus(payment.id);
  const refresh = useRefreshGatewayPayment(payment.id);
  const status = statusQuery.data?.status ?? refresh.data?.status ?? payment.status;
  const statusLabel =
    statusQuery.data?.status_label ?? refresh.data?.status_label ?? payment.status_label;
  const failureReason = statusQuery.data?.failure_reason ?? "";
  const settled = status === "paid" || status === "failed" || status === "rejected";
  const previousStatus = React.useRef(status);

  /** Once the provider settles, refresh the page data so this card is replaced. */
  React.useEffect(() => {
    if (!followSettlement || !settled || previousStatus.current === status) return;
    previousStatus.current = status;
    if (status === "paid") {
      toast.success("Payment confirmed. Your subscription is now active.");
    } else {
      toast.error(failureReason || "The payment did not go through.");
    }
    void queryClient.invalidateQueries({ queryKey: queryKeys.mySubscription });
    void queryClient.invalidateQueries({ queryKey: ["payments"] });
    void queryClient.invalidateQueries({ queryKey: ["subscriptions"] });
    void queryClient.invalidateQueries({ queryKey: ["subscription"] });
    void queryClient.invalidateQueries({ queryKey: ["invoices"] });
    void queryClient.invalidateQueries({ queryKey: ["invoice"] });
    void queryClient.invalidateQueries({ queryKey: queryKeys.dashboard });
  }, [followSettlement, settled, status, failureReason, queryClient]);

  /**
   * The refresh endpoint also invalidates the page data, which would drop the
   * pending payment under the receipt, so checkout only re-reads the poll.
   */
  function checkStatus() {
    if (followSettlement) {
      refresh.mutate();
      return;
    }
    void statusQuery.refetch();
  }

  return (
    <Card className="border-brand-gold/40 bg-brand-gold/5">
      <CardContent className="flex items-start gap-3 p-4 text-sm">
        <Info className="mt-0.5 size-4 shrink-0 text-brand-gold" aria-hidden />
        <div className="flex-1 space-y-2">
          <p className="font-medium">Online payment in progress</p>
          <p className="text-muted-foreground">
            {formatMoney(payment.amount, payment.currency)} via {payment.method_label}
            {payment.phone_number ? ` · ${payment.phone_number}` : ""}. Approve the prompt from the
            provider. This card checks the status every two seconds.
          </p>
          <p className="text-muted-foreground">Status: {statusLabel}</p>
          {settled && status !== "paid" ? (
            <p className="rounded-md border border-destructive/40 bg-destructive/5 px-3 py-2 text-destructive">
              {failureReason || "The provider did not complete this payment."}
            </p>
          ) : null}
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={checkStatus}
              disabled={refresh.isPending}
            >
              {refresh.isPending ? "Checking…" : "Check status"}
            </Button>
            {status === "paid" && followSettlement ? (
              <ReceiptButton paymentId={payment.id} />
            ) : null}
          </div>
          {refresh.isError ? (
            <p className="text-destructive">
              {describeError(refresh.error, "We could not reach the payment provider.")}
            </p>
          ) : null}
        </div>
      </CardContent>
    </Card>
  );
}

/**
 * The "money is still owed" block used by the subscription page and by checkout
 * when the student arrives with a plan awaiting payment. It opens the gateway
 * dialog for that subscription; once a collection exists the polling card takes
 * over.
 */
export function PendingPaymentPrompt({
  subscriptionId,
  planName,
  amount,
  currency,
  description,
}: {
  subscriptionId: string;
  planName: string;
  amount: string;
  currency: string;
  /** Overrides the default "pay to activate" copy (for a balance payment). */
  description?: string;
}) {
  const [open, setOpen] = React.useState(false);

  return (
    <>
      <Card className="border-brand-gold/40 bg-brand-gold/5">
        <CardContent className="flex flex-wrap items-start justify-between gap-3 p-4 text-sm">
          <div className="flex items-start gap-3">
            <Info className="mt-0.5 size-4 shrink-0 text-brand-gold" aria-hidden />
            <div className="space-y-1">
              <p className="font-medium">Payment needed</p>
              <p className="text-muted-foreground">
                {description ??
                  `${formatMoney(amount, currency)} for ${planName}. Pay by mobile money to activate it; the prompt arrives on the number you enter.`}
              </p>
            </div>
          </div>
          <Button size="sm" onClick={() => setOpen(true)}>
            Pay with mobile money
          </Button>
        </CardContent>
      </Card>
      <GatewayPaymentDialog
        subscriptionId={subscriptionId}
        amount={amount}
        currency={currency}
        open={open}
        onOpenChange={setOpen}
      />
    </>
  );
}

