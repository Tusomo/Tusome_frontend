"use client";

import { useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Clock, CreditCard } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import * as React from "react";
import { toast } from "sonner";

import { ErrorBlock, LoadingBlock } from "@/components/console/query-state";
import { StudentPageHero } from "@/components/student/student-page-hero";
import { BillingCheckoutSummary } from "@/components/subscriptions/billing-checkout-summary";
import { PaymentSuccessView } from "@/components/subscriptions/checkout-payment-views";
import { GatewayPaymentDialog } from "@/components/subscriptions/gateway-payment-dialog";
import {
  PendingGatewayPaymentCard,
  ReceiptButton,
} from "@/components/subscriptions/pending-gateway-payment-card";
import { SubjectCartSummary } from "@/components/subscriptions/subject-cart-summary";
import { SubjectPaymentPrompt } from "@/components/subscriptions/subject-payment-prompt";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { describeError, toFieldErrors } from "@/lib/api/client";
import { queryKeys } from "@/lib/query/keys";
import {
  useBillingQuote,
  useMySubscription,
  usePaymentStatus,
  useStartSubscription,
  useStartTrial,
} from "@/lib/query/subscriptions";
import {
  defaultPaymentChoice,
  amountForChoice,
  type PaymentChoice as Choice,
} from "@/components/subscriptions/payment-choice";
import { isValidWalletNumber } from "@/lib/validation/subscriptions";

type CheckoutViewProps = {
  /** Subject ids handed over by the cart or onboarding wizard. */
  subjectIds: string[];
};

type Phase = "polling" | "paid" | "failed";

/** Confirms a subject cart, starts it, then follows the mobile-money collection. */
export function CheckoutView({ subjectIds }: CheckoutViewProps) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const quote = useBillingQuote(subjectIds);
  const mine = useMySubscription();
  const start = useStartSubscription();
  const startTrial = useStartTrial();

  const [chosen, setChosen] = React.useState<Choice | null>(null);
  const [phone, setPhone] = React.useState("");
  const [phoneError, setPhoneError] = React.useState<string | undefined>();
  const [formError, setFormError] = React.useState<string | null>(null);
  const [gateway, setGateway] = React.useState<{
    subscriptionId: string;
    amount: string;
    partPayment: boolean;
  } | null>(null);
  const [gatewayOpen, setGatewayOpen] = React.useState(false);

  const subscription = mine.data?.subscription ?? null;
  const pendingPayment = mine.data?.pending_payment ?? null;
  const status = usePaymentStatus(pendingPayment?.id ?? null);
  const snapshot = status.data;
  const paid = snapshot?.status === "paid" ? snapshot : null;
  const phase: Phase = paid
    ? "paid"
    : snapshot?.status === "failed" || snapshot?.status === "rejected"
      ? "failed"
      : "polling";

  React.useEffect(() => {
    if (phase === "polling") return;
    return () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.mySubscription });
      void queryClient.invalidateQueries({ queryKey: ["payments"] });
      void queryClient.invalidateQueries({ queryKey: ["invoices"] });
      void queryClient.invalidateQueries({ queryKey: queryKeys.dashboard });
    };
  }, [phase, queryClient]);

  if (quote.isPending || mine.isPending) {
    return (
      <div className="space-y-6">
        <StudentPageHero eyebrow="Checkout" title="Confirm your subjects" icon={CreditCard} />
        <LoadingBlock rows={3} label="Calculating your total" />
      </div>
    );
  }

  if (quote.isError || !quote.data) {
    return (
      <div className="space-y-6">
        <StudentPageHero eyebrow="Checkout" title="Confirm your subjects" icon={CreditCard} />
        <ErrorBlock
          message="We could not calculate this cart. No package price is set for this cart size."
          onRetry={() => void quote.refetch()}
        />
        <Button asChild variant="outline">
          <Link href="/student/subscription">
            <ArrowLeft className="size-4" aria-hidden />
            Back to subjects
          </Link>
        </Button>
      </div>
    );
  }

  if (mine.isError || !mine.data) {
    return (
      <div className="space-y-6">
        <StudentPageHero eyebrow="Checkout" title="Confirm your subjects" icon={CreditCard} />
        <ErrorBlock
          message="We could not load your subscription."
          onRetry={() => void mine.refetch()}
        />
      </div>
    );
  }

  const currentQuote = quote.data;
  // The default comes from the server quote; an explicit pick only sticks while the
  // quote still allows a deposit.
  const defaultChoice = defaultPaymentChoice(currentQuote);
  const choice: Choice =
    chosen === "deposit" && defaultChoice === "full" ? "full" : (chosen ?? defaultChoice);
  // Every priced cart is collected through MarzPay; a zero total starts at once.
  const requiresPayment = Number(currentQuote.total_amount) > 0;
  const trial = currentQuote.trial;
  const trialLength =
    trial.duration_unit === "hours"
      ? `${trial.duration} hour${trial.duration === 1 ? "" : "s"}`
      : `${trial.duration} day${trial.duration === 1 ? "" : "s"}`;
  const openSubscription =
    subscription &&
    ["pending_payment", "trial_pending", "active", "trialing"].includes(subscription.status);

  async function handleStart() {
    setPhoneError(undefined);
    setFormError(null);
    if (requiresPayment && !isValidWalletNumber(phone)) {
      setPhoneError("Enter a valid mobile money number, e.g. 0772 123 456.");
      return;
    }
    try {
      const created = await start.mutateAsync({ subjects: subjectIds });
      if (created.status === "pending_payment" && requiresPayment) {
        setGateway({
          subscriptionId: created.id,
          amount: amountForChoice(currentQuote, choice),
          partPayment: choice === "deposit",
        });
        setGatewayOpen(true);
        toast.success("Approve the prompt on your phone to activate your subscription.");
      } else {
        toast.success("Your subscription is active.");
        router.replace("/student/subscription");
      }
    } catch (error) {
      const fields = toFieldErrors(error);
      if (fields.phone_number) {
        setPhoneError(fields.phone_number);
      } else if (fields.subjects) {
        setFormError(fields.subjects);
      } else {
        setFormError(describeError(error, "The subscription could not be started."));
      }
    }
  }

  async function handleStartTrial() {
    setFormError(null);
    try {
      await startTrial.mutateAsync(subjectIds);
      toast.success("Your 48-hour free trial has started.");
      router.replace("/student/subscription");
    } catch (error) {
      setFormError(describeError(error, "The free trial could not be started."));
    }
  }

  if (subscription?.status === "pending_payment") {
    return (
      <div className="space-y-6">
        <StudentPageHero
          eyebrow="Checkout"
          icon={CreditCard}
          title={phase === "paid" ? "Payment complete" : "Complete your payment"}
          description={
            phase === "paid"
              ? `${subscription.display_name} is active. Keep the receipt for your records.`
              : `Finish paying for ${subscription.display_name} — this page follows the collection for you.`
          }
          actions={
            <Button asChild variant="outline">
              <Link href="/student/subscription">
                <ArrowLeft className="size-4" aria-hidden />
                Subscription
              </Link>
            </Button>
          }
        />

        {paid ? (
          <PaymentSuccessView
            planName={subscription.display_name}
            amountLabel={paid.amount_label}
            receiptNumber={paid.receipt_number}
            paymentId={paid.id}
          />
        ) : phase === "failed" ? (
          <>
            <Alert variant="destructive">
              <AlertTitle>Payment not completed</AlertTitle>
              <AlertDescription>
                {snapshot?.failure_reason || "The provider did not confirm this collection."}{" "}
                Nothing was activated; you can try again safely.
              </AlertDescription>
            </Alert>
            <SubjectPaymentPrompt subscription={subscription} label="Try payment again" />
          </>
        ) : pendingPayment ? (
          <PendingGatewayPaymentCard payment={pendingPayment} followSettlement={false} />
        ) : (
          <SubjectPaymentPrompt subscription={subscription} label="Complete your payment" />
        )}

        {phase === "polling" && pendingPayment ? (
          <Card>
            <CardHeader>
              <CardTitle className="text-base">While the prompt is pending</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm text-muted-foreground">
              <p>Approve the mobile money prompt on your phone with your PIN.</p>
              <p>
                This page checks the provider every couple of seconds and moves on by itself
                once the payment is confirmed.
              </p>
              <p>You can leave this page; the collection still settles.</p>
            </CardContent>
          </Card>
        ) : null}
      </div>
    );
  }

  if (openSubscription && subscription) {
    return (
      <div className="space-y-6">
        <StudentPageHero
          eyebrow="Checkout"
          icon={CreditCard}
          title="You already have a subscription"
          description={`${subscription.display_name} is in progress. Open it to review or cancel before starting another.`}
          actions={
            <Button asChild variant="outline">
              <Link href="/student/subscription">
                <ArrowLeft className="size-4" aria-hidden />
                Subscription
              </Link>
            </Button>
          }
        />
        {subscription.status === "active" && subscription.latest_payment?.status === "paid" ? (
          <div className="flex flex-wrap gap-2">
            <ReceiptButton paymentId={subscription.latest_payment.id} />
          </div>
        ) : null}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <StudentPageHero
        eyebrow="Checkout"
        icon={CreditCard}
        title="Confirm your subjects"
        description="Your level and subject choices are saved. Review the total, choose how much to pay now, then approve the mobile money prompt."
        actions={
          <Button asChild variant="outline">
            <Link href="/student/subscription">
              <ArrowLeft className="size-4" aria-hidden />
              Change subjects
            </Link>
          </Button>
        }
      />

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start">
        <div className="space-y-4">
          {trial.available ? (
            <Card className="border-primary/40">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <Clock className="size-4 text-foreground" strokeWidth={1.75} aria-hidden />
                  Option B — start a {trialLength} free trial
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-sm">
                <p className="text-muted-foreground">
                  Try {currentQuote.subjects.map((subject) => subject.name).join(", ")} at no
                  cost. Once per student, 48 hours, with full access to live classes,
                  assessments and resources. Paying later starts a full paid period and the
                  trial time is never counted against it.
                </p>
                <Button
                  onClick={() => void handleStartTrial()}
                  disabled={startTrial.isPending}
                  className="w-full sm:w-auto"
                >
                  <Clock className="size-4" strokeWidth={1.75} aria-hidden />
                  {startTrial.isPending ? "Starting trial…" : "Start 48-hour free trial"}
                </Button>
              </CardContent>
            </Card>
          ) : (
            <Alert>
              <AlertTitle>Free trial unavailable</AlertTitle>
              <AlertDescription>{trial.message}</AlertDescription>
            </Alert>
          )}

          <Card>
            <CardHeader>
              <CardTitle className="text-base">
                {trial.available
                  ? "Option A — pay now"
                  : requiresPayment
                    ? "Choose how to pay"
                    : "Ready to start"}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <BillingCheckoutSummary
                quote={currentQuote}
                choice={choice}
                onChoiceChange={setChosen}
                phone={phone}
                onPhoneChange={(value) => {
                  setPhone(value);
                  if (phoneError) setPhoneError(undefined);
                }}
                phoneError={phoneError}
                error={formError}
                pending={start.isPending}
                requiresPayment={requiresPayment}
                onSubmit={() => void handleStart()}
                onCancel={() => router.push("/student/subscription")}
                submitLabel={requiresPayment ? undefined : "Start subscription"}
              />
            </CardContent>
          </Card>
        </div>

        <SubjectCartSummary quote={currentQuote} title="Your cart" />
      </div>

      {gateway ? (
        <GatewayPaymentDialog
          subscriptionId={gateway.subscriptionId}
          amount={gateway.amount}
          currency={currentQuote.currency}
          partPayment={gateway.partPayment}
          autoStart
          open={gatewayOpen}
          onOpenChange={setGatewayOpen}
        />
      ) : null}
    </div>
  );
}
