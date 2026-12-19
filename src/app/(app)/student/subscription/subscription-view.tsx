"use client";

import { Clock, CreditCard, Info, ShoppingBag } from "lucide-react";
import Link from "next/link";
import * as React from "react";
import { toast } from "sonner";

import { ConfirmDialog } from "@/components/console/confirm-dialog";
import { EmptyBlock, ErrorBlock, LoadingBlock } from "@/components/console/query-state";
import { SubscriptionAccessBadge, SubscriptionStatusBadge } from "@/components/console/status-badge";
import { StudentPageHero } from "@/components/student/student-page-hero";
import { InvoiceCard } from "@/components/subscriptions/invoice-card";
import {
  PendingGatewayPaymentCard,
  ReceiptButton,
} from "@/components/subscriptions/pending-gateway-payment-card";
import { SubjectCart } from "@/components/subscriptions/subject-cart";
import { SubjectCartSummary } from "@/components/subscriptions/subject-cart-summary";
import { SubjectPaymentPrompt } from "@/components/subscriptions/subject-payment-prompt";
import { TrialStatusCard } from "@/components/subscriptions/trial-status-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { describeError } from "@/lib/api/client";
import { formatDate, formatMoney } from "@/lib/format";
import {
  useBillingCatalog,
  useBillingQuote,
  useCancelSubscription,
  useMySubscription,
  useStartTrial,
} from "@/lib/query/subscriptions";

export function SubscriptionView() {
  const mine = useMySubscription();
  const catalog = useBillingCatalog();
  const cancel = useCancelSubscription();
  const startTrial = useStartTrial();
  const [selected, setSelected] = React.useState<string[]>([]);
  const quote = useBillingQuote(selected);

  if (mine.isPending) {
    return (
      <div className="space-y-6">
        <StudentPageHero eyebrow="Student" title="Subscription" icon={CreditCard} />
        <LoadingBlock rows={3} label="Loading your subscription" />
      </div>
    );
  }

  if (mine.isError || !mine.data) {
    return (
      <div className="space-y-6">
        <StudentPageHero eyebrow="Student" title="Subscription" icon={CreditCard} />
        <ErrorBlock
          message="We could not load your subscription."
          onRetry={() => void mine.refetch()}
        />
      </div>
    );
  }

  const {
    subscription,
    trial,
    trial_availability: trialAvailability,
    entitlements,
    access,
    pending_payment: pendingPayment,
  } = mine.data;
  const isLive = subscription?.status === "active" || subscription?.status === "trialing";
  /** A trial has no paid period to run out: stopping it ends access now. */
  const isTrial = subscription?.status === "trialing";
  const ended = subscription?.status === "expired" || subscription?.status === "cancelled";
  const balanceDue = Number(access.outstanding_balance) > 0;
  const accessSuspended = access.status === "suspended";
  const paidPaymentId =
    subscription?.latest_payment?.status === "paid" ? subscription.latest_payment.id : null;
  const needsPayment = Boolean(subscription && subscription.status === "pending_payment" && !pendingPayment);

  function toggleSubject(subjectId: string) {
    setSelected((current) =>
      current.includes(subjectId)
        ? current.filter((item) => item !== subjectId)
        : [...current, subjectId],
    );
  }

  async function handleCancel(immediate: boolean) {
    if (!subscription) return;
    try {
      await cancel.mutateAsync({
        id: subscription.id,
        immediate,
        reason: immediate ? "Ended immediately by the student." : "Cancelled by the student.",
      });
      toast.success(
        immediate
          ? isTrial
            ? "Your free trial has ended."
            : "Your subscription has ended and access stopped now."
          : "Subscription cancelled at the end of the period.",
      );
    } catch (error) {
      toast.error(describeError(error, "The subscription could not be cancelled."));
    }
  }

  async function handleStartTrial() {
    if (selected.length === 0) return;
    try {
      await startTrial.mutateAsync(selected);
      setSelected([]);
      toast.success("Your 48-hour free trial has started.");
    } catch (error) {
      toast.error(describeError(error, "The free trial could not be started."));
    }
  }

  const activePackageSizes = (catalog.data?.package_prices ?? [])
    .filter((row) => row.is_active)
    .map((row) => row.subject_count);
  const selectedHasPackage =
    selected.length > 0 && activePackageSizes.includes(selected.length);
  const checkoutHref = `/student/subscription/checkout?subjects=${selected.join(",")}`;

  return (
    <div className="space-y-6">
      <StudentPageHero
        eyebrow="Student"
        title="Subscription"
        description="A subscription covers the subjects you choose for the configured number of weeks. Your cart is sold as one flat package total for its size, and paid subscriptions activate as soon as mobile money confirms. Every student can try the platform once for 48 hours, free."
        icon={CreditCard}
        stats={
          subscription
            ? [
                { label: "Coverage", value: subscription.display_name },
                {
                  label: "Days remaining",
                  value:
                    subscription.days_remaining === null
                      ? "—"
                      : String(subscription.days_remaining),
                },
                {
                  label: "Status",
                  value:
                    subscription.status.charAt(0).toUpperCase() +
                    subscription.status.slice(1).replace("_", " "),
                },
              ]
            : undefined
        }
      />

      {trial ? (
        <TrialStatusCard
          key={`${trial.status}-${trial.seconds_remaining ?? 0}`}
          trial={trial}
        />
      ) : null}

      {subscription ? (
        <Card className="overflow-hidden border-t-4 border-t-brand-gold">
          <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-3 space-y-0">
            <div className="space-y-1">
              <CardTitle className="text-lg">{subscription.display_name}</CardTitle>
              <p className="text-sm text-muted-foreground">
                {formatMoney(subscription.effective_price, subscription.effective_currency)} ·{" "}
                {subscription.duration_weeks
                  ? `${subscription.duration_weeks} week${subscription.duration_weeks === 1 ? "" : "s"}`
                  : subscription.plan
                    ? `${subscription.plan.duration_days} days`
                    : "Access period"}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <SubscriptionStatusBadge status={subscription.status} />
              {isLive ? <SubscriptionAccessBadge status={access.status ?? "active"} /> : null}
              {subscription.cancel_at_period_end ? (
                <Badge variant="outline">Ends at period end</Badge>
              ) : null}
            </div>
          </CardHeader>
          <CardContent className="space-y-4 text-sm">
            <div className="grid gap-3 sm:grid-cols-2">
              <p>
                <span className="text-muted-foreground">Current period ends</span>
                <br />
                <span className="font-medium">{formatDate(subscription.current_period_end)}</span>
              </p>
              <p>
                <span className="text-muted-foreground">Days remaining</span>
                <br />
                <span className="font-medium tabular-nums">
                  {subscription.days_remaining ?? "—"}
                </span>
              </p>
              {balanceDue ? (
                <p>
                  <span className="text-muted-foreground">Outstanding balance</span>
                  <br />
                  <span className="font-medium tabular-nums">
                    {access.outstanding_balance_label}
                    {access.balance_due_at ? ` · due ${formatDate(access.balance_due_at)}` : ""}
                  </span>
                </p>
              ) : null}
            </div>

            {subscription.subjects.length > 0 ? (
              <div className="space-y-2">
                <p className="text-muted-foreground">Subjects in this subscription</p>
                <ul className="grid gap-2 sm:grid-cols-2">
                  {subscription.subjects.map((subject) => (
                    <li
                      key={subject.id}
                      className="flex items-center justify-between gap-3 rounded-md border border-border px-3 py-2"
                    >
                      <span>
                        <span className="font-medium">{subject.name}</span>
                        <span className="ml-2 text-xs text-muted-foreground">
                          {subject.code}
                        </span>
                      </span>
                      <span className="text-xs tabular-nums text-muted-foreground">
                        {formatMoney(subject.price_amount, subscription.effective_currency)}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            ) : subscription.plan && subscription.plan.subject_limit === null ? (
              <p className="text-muted-foreground">
                Every subject is covered by this legacy plan.
              </p>
            ) : null}

            {accessSuspended ? (
              <p className="rounded-md border border-destructive/40 bg-destructive/5 px-3 py-2 text-destructive">
                {access.suspend_reason ||
                  "Access is paused until the outstanding balance is settled."}
              </p>
            ) : null}

            {entitlements.length > 0 ? (
              <ul className="space-y-2">
                {entitlements.map((entitlement) => (
                  <li
                    key={entitlement.key}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border px-3 py-2"
                  >
                    <span>{entitlement.label}</span>
                    <span className="text-muted-foreground tabular-nums">
                      {entitlement.used ?? 0} used
                      {entitlement.limit_value === null
                        ? " · unlimited"
                        : ` of ${entitlement.limit_value} this month`}
                    </span>
                  </li>
                ))}
              </ul>
            ) : null}

            {isLive && !subscription.cancel_at_period_end ? (
              <div className="flex flex-wrap gap-2">
                <ConfirmDialog
                  trigger={
                    <Button variant="outline" size="sm">
                      {isTrial ? "End free trial" : "Cancel at period end"}
                    </Button>
                  }
                  title={isTrial ? "End your free trial now?" : "Cancel your subscription?"}
                  description={
                    isTrial
                      ? "The trial stops immediately and the hours you have left are not carried over. A trial can only be used once, so you cannot restart it — you can subscribe at any time."
                      : "You keep access until the current period ends. Live classes already booked stay confirmed."
                  }
                  confirmLabel={isTrial ? "End free trial" : "Cancel subscription"}
                  destructive
                  pending={cancel.isPending}
                  onConfirm={() => void handleCancel(false)}
                />
                {isTrial ? null : (
                  <ConfirmDialog
                    trigger={
                      <Button variant="ghost" size="sm" className="text-destructive">
                        End now
                      </Button>
                    }
                    title="End your subscription now?"
                    description={`Access to your subjects stops as soon as you confirm, and the rest of the period is not refunded. You can subscribe again at any time${
                      subscription.current_period_end
                        ? ` — the period you have paid for would have run to ${formatDate(subscription.current_period_end)}`
                        : ""
                    }.`}
                    confirmLabel="End now, no refund"
                    destructive
                    pending={cancel.isPending}
                    onConfirm={() => void handleCancel(true)}
                  />
                )}
                {paidPaymentId ? <ReceiptButton paymentId={paidPaymentId} /> : null}
              </div>
            ) : paidPaymentId ? (
              <div className="flex flex-wrap gap-2">
                <ReceiptButton paymentId={paidPaymentId} />
              </div>
            ) : null}
          </CardContent>
        </Card>
      ) : (
        <EmptyBlock
          icon={ShoppingBag}
          title="No subscription yet"
          description="Choose a subject cart below, or start your one-time 48-hour free trial first."
        />
      )}

      {subscription?.invoice ? (
        <section aria-labelledby="billing-history" className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2
              id="billing-history"
              className="flex items-center gap-2 font-heading text-lg font-semibold"
            >
              <span aria-hidden className="h-5 w-1.5 rounded-full bg-brand-gold" />
              Invoices &amp; payments
            </h2>
            <Button asChild variant="ghost" size="sm">
              <Link href="/student/invoices">View all invoices</Link>
            </Button>
          </div>
          <InvoiceCard
            invoice={subscription.invoice}
            payments={subscription.payments}
            paymentAction={(payment) =>
              payment.status === "paid" ? <ReceiptButton paymentId={payment.id} /> : null
            }
          />
        </section>
      ) : null}

      {pendingPayment ? (
        pendingPayment.is_gateway ? (
          <PendingGatewayPaymentCard payment={pendingPayment} />
        ) : (
          <Card className="border-brand-gold/40 bg-brand-gold/5">
            <CardContent className="flex items-start gap-3 p-4 text-sm">
              <Info className="mt-0.5 size-4 shrink-0 text-brand-gold" aria-hidden />
              <div className="space-y-1">
                <p className="font-medium">Payment recorded outside the gateway</p>
                <p className="text-muted-foreground">
                  {formatMoney(pendingPayment.amount, pendingPayment.currency)} via{" "}
                  {pendingPayment.method.replace("_", " ")}
                  {pendingPayment.reference
                    ? ` · reference ${pendingPayment.reference}`
                    : ""}
                  . Online verification is not available for this row — contact support
                  with the reference so they can settle it.
                </p>
              </div>
            </CardContent>
          </Card>
        )
      ) : null}

      {needsPayment && subscription ? (
        <SubjectPaymentPrompt subscription={subscription} label="Complete your payment" />
      ) : null}

      {balanceDue && subscription && !pendingPayment && !needsPayment ? (
        <SubjectPaymentPrompt
          subscription={subscription}
          amountOverride={access.outstanding_balance}
          label="Balance payment"
          description={`${access.outstanding_balance_label} is still owed on this subscription. Settle it by mobile money to restore access immediately; the prompt arrives on the number you enter.`}
        />
      ) : null}

      {(!subscription || ended) && !isLive ? (
        <section aria-labelledby="subject-cart" className="space-y-3">
          <h2
            id="subject-cart"
            className="flex items-center gap-2 font-heading text-lg font-semibold"
          >
            <span aria-hidden className="h-5 w-1.5 rounded-full bg-brand-gold" />
            Choose your subjects
          </h2>

          <Card className="border-primary/40">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Clock className="size-4 text-foreground" strokeWidth={1.75} aria-hidden />
                Start your one-time free trial
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <p className="text-muted-foreground">
                Once per student · 48 hours · full access. Choose your subjects below, then
                start the trial instead of paying.
              </p>
              {trialAvailability.available ? (
                <Button
                  onClick={() => void handleStartTrial()}
                  disabled={selected.length === 0 || startTrial.isPending}
                  className="w-full sm:w-auto"
                >
                  <Clock className="size-4" strokeWidth={1.75} aria-hidden />
                  {startTrial.isPending
                    ? "Starting trial…"
                    : selected.length === 0
                      ? "Choose subjects first"
                      : `Start 48-hour trial for ${selected.length} subject${
                          selected.length === 1 ? "" : "s"
                        }`}
                </Button>
              ) : (
                <p className="rounded-md border border-border bg-muted/40 px-3 py-2 text-muted-foreground">
                  {trialAvailability.message}
                </p>
              )}
            </CardContent>
          </Card>

          {catalog.isPending ? <LoadingBlock rows={3} label="Loading subjects" /> : null}
          {catalog.isError ? (
            <ErrorBlock
              message="We could not load the subjects."
              onRetry={() => void catalog.refetch()}
            />
          ) : null}

          {catalog.data ? (
            <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start">
              <SubjectCart
                id="subscription-subjects"
                subjects={catalog.data.subjects}
                selected={selected}
                durationWeeks={catalog.data.duration_weeks}
                packageSizes={activePackageSizes}
                onToggle={toggleSubject}
              />
              <SubjectCartSummary
                quote={quote.data}
                loading={quote.isPending}
                action={
                  selectedHasPackage ? (
                    <Button asChild className="w-full">
                      <Link href={checkoutHref}>Continue to checkout</Link>
                    </Button>
                  ) : (
                    <Button className="w-full" disabled>
                      {selected.length === 0
                        ? "Choose at least one subject"
                        : "No package for this cart size"}
                    </Button>
                  )
                }
              />
            </div>
          ) : null}
        </section>
      ) : null}
    </div>
  );
}

