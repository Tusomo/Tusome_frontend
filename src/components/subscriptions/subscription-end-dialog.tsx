"use client";

import { Ban } from "lucide-react";
import * as React from "react";
import { toast } from "sonner";

import { InlineSpinner } from "@/components/console/query-state";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { describeError } from "@/lib/api/client";
import type { SubscriptionSummary } from "@/lib/api/types";
import { formatDate } from "@/lib/format";
import { useCancelSubscription } from "@/lib/query/subscriptions";

/** Statuses where ending a subscription is still a real state change. */
const ENDABLE_STATUSES = new Set(["pending_payment", "trialing", "active"]);

/**
 * Ends one student's subscription on their behalf.
 *
 * An administrator always ends it immediately — there is no point scheduling an
 * end for somebody who asked now — so nothing is refunded and the dialog says so
 * before the click. The optional reason is stored on the row, written to the
 * activity log and shown to the student, which is what a front-desk refund or a
 * duplicate cart needs to be reconciled later.
 */
export function SubscriptionEndDialog({ subscription }: { subscription: SubscriptionSummary }) {
  const [open, setOpen] = React.useState(false);
  const [reason, setReason] = React.useState("");
  const cancel = useCancelSubscription();
  const isTrial = subscription.status === "trialing";
  const student = subscription.user.full_name || subscription.user.email;
  const reasonId = `end-subscription-reason-${subscription.id}`;

  if (!ENDABLE_STATUSES.has(subscription.status)) return null;

  async function handleEnd() {
    try {
      await cancel.mutateAsync({
        id: subscription.id,
        immediate: true,
        reason: reason.trim(),
      });
      toast.success(`${subscription.display_name} has ended.`);
      setReason("");
      setOpen(false);
    } catch (error) {
      toast.error(describeError(error, "The subscription could not be ended."));
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) setReason("");
      }}
    >
      <DialogTrigger asChild>
        <Button variant="ghost" size="sm" className="text-destructive">
          <Ban className="size-4" aria-hidden />
          {isTrial ? "End trial" : "End"}
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {isTrial
              ? `End the free trial for ${student}?`
              : `End ${subscription.display_name} for ${student}?`}
          </DialogTitle>
          <DialogDescription>
            Access stops immediately and nothing already collected is refunded.
            {subscription.current_period_end
              ? ` The current period runs to ${formatDate(subscription.current_period_end)}.`
              : ""}{" "}
            {student} can subscribe again at any time.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-1.5">
          <Label htmlFor={reasonId}>Reason (optional)</Label>
          <Textarea
            id={reasonId}
            rows={3}
            maxLength={500}
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            placeholder="Requested at the front desk — the student is moving to another cart."
          />
          <p className="text-xs text-muted-foreground">
            Kept on the subscription and in the activity log, and included in the student&apos;s
            notification.
          </p>
        </div>

        <div className="flex flex-wrap justify-end gap-2">
          <Button type="button" variant="outline" onClick={() => setOpen(false)}>
            Keep subscription
          </Button>
          <Button
            type="button"
            variant="destructive"
            disabled={cancel.isPending}
            onClick={() => void handleEnd()}
          >
            {cancel.isPending ? (
              <InlineSpinner label="Ending" />
            ) : isTrial ? (
              "End free trial"
            ) : (
              "End subscription"
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
