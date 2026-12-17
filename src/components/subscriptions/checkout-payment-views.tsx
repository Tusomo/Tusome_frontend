"use client";

import { ArrowRight, CheckCircle2 } from "lucide-react";
import { useRouter } from "next/navigation";
import * as React from "react";

import { ReceiptButton } from "@/components/subscriptions/pending-gateway-payment-card";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

/** How long the receipt stays on screen before the dashboard takes over. */
const REDIRECT_SECONDS = 5;

/**
 * The end of a successful checkout.
 *
 * The money is already collected by the time this renders, so the card offers the
 * receipt straight away and then hands the student back to the dashboard on its
 * own; the button is there for anyone who does not want to wait.
 */
export function PaymentSuccessView({
  planName,
  amountLabel,
  receiptNumber,
  paymentId,
}: {
  planName: string;
  amountLabel: string;
  receiptNumber: string;
  paymentId: string;
}) {
  const router = useRouter();
  const [seconds, setSeconds] = React.useState(REDIRECT_SECONDS);

  React.useEffect(() => {
    if (seconds <= 0) {
      router.replace("/student");
      return;
    }
    const timer = window.setTimeout(() => setSeconds((value) => value - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [seconds, router]);

  return (
    <Card className="border-primary/30 bg-primary/5">
      <CardContent className="flex flex-col items-center gap-4 p-6 text-center">
        <span className="flex size-12 items-center justify-center rounded-full bg-primary/10 text-primary">
          <CheckCircle2 className="size-7" aria-hidden />
        </span>
        <div className="space-y-1">
          <h2 className="font-heading text-xl font-semibold">Payment received</h2>
          <p className="text-muted-foreground">
            {amountLabel} confirmed for {planName}. Your subscription is active.
          </p>
        </div>
        <p className="text-sm text-muted-foreground">
          Receipt <span className="font-medium text-foreground">{receiptNumber}</span>
        </p>
        <div className="flex flex-wrap items-center justify-center gap-2">
          <ReceiptButton paymentId={paymentId} />
          <Button onClick={() => router.replace("/student")}>
            Go to dashboard
            <ArrowRight className="size-4" aria-hidden />
          </Button>
        </div>
        <p className="text-xs text-muted-foreground" role="status" aria-live="polite">
          {seconds > 0
            ? `Taking you to your dashboard in ${seconds}s.`
            : "Opening your dashboard…"}
        </p>
      </CardContent>
    </Card>
  );
}
