import type { ReactNode } from "react";

import { Badge } from "@/components/ui/badge";
import type {
  AccessStatus,
  AssessmentWindowState,
  AttemptStatus,
  ClassStatus,
  InvoiceStatus,
  PaymentStatus,
  ResourceStatus,
  SubscriptionStatus,
  TutorApprovalStatus,
} from "@/lib/api/types";

type StatusVariant = "default" | "secondary" | "destructive" | "outline";

/**
 * Status pills carry a small "live" dot in the variant's own colour. The label
 * always states the status in words, so the dot is decorative, never the only
 * signal.
 */
function StatusBadge({
  variant,
  className,
  children,
}: {
  variant: StatusVariant;
  className?: string;
  children: ReactNode;
}) {
  return (
    <Badge variant={variant} className={className}>
      <span aria-hidden className="size-1.5 rounded-full bg-current" />
      {children}
    </Badge>
  );
}

const RESOURCE_VARIANTS: Record<ResourceStatus, "default" | "secondary" | "destructive" | "outline"> =
  {
    draft: "outline",
    pending: "secondary",
    published: "default",
    rejected: "destructive",
  };

const RESOURCE_LABELS: Record<ResourceStatus, string> = {
  draft: "Draft",
  pending: "In review",
  published: "Published",
  rejected: "Rejected",
};

const TUTOR_VARIANTS: Record<TutorApprovalStatus, "default" | "secondary" | "destructive"> = {
  pending: "secondary",
  approved: "default",
  rejected: "destructive",
};

const TUTOR_LABELS: Record<TutorApprovalStatus, string> = {
  pending: "Pending review",
  approved: "Approved",
  rejected: "Rejected",
};

export function ResourceStatusBadge({ status }: { status: ResourceStatus }) {
  return <StatusBadge variant={RESOURCE_VARIANTS[status]}>{RESOURCE_LABELS[status]}</StatusBadge>;
}

export function TutorStatusBadge({ status }: { status: TutorApprovalStatus }) {
  return <StatusBadge variant={TUTOR_VARIANTS[status]}>{TUTOR_LABELS[status]}</StatusBadge>;
}

export function ActiveBadge({ active }: { active: boolean }) {
  return (
    <StatusBadge variant={active ? "secondary" : "outline"}>
      {active ? "Active" : "Deactivated"}
    </StatusBadge>
  );
}

const CLASS_VARIANTS: Record<ClassStatus, "default" | "secondary" | "destructive" | "outline"> = {
  scheduled: "secondary",
  live: "default",
  completed: "outline",
  cancelled: "destructive",
};

const CLASS_LABELS: Record<ClassStatus, string> = {
  scheduled: "Scheduled",
  live: "Live now",
  completed: "Completed",
  cancelled: "Cancelled",
};

const SUBSCRIPTION_VARIANTS: Record<
  SubscriptionStatus,
  "default" | "secondary" | "destructive" | "outline"
> = {
  pending_payment: "secondary",
  trial_pending: "secondary",
  trialing: "outline",
  active: "default",
  cancelled: "destructive",
  expired: "outline",
};

const SUBSCRIPTION_LABELS: Record<SubscriptionStatus, string> = {
  pending_payment: "Awaiting payment",
  trial_pending: "Trial awaiting approval",
  trialing: "Free trial",
  active: "Active",
  cancelled: "Cancelled",
  expired: "Expired",
};

const PAYMENT_VARIANTS: Record<PaymentStatus, "default" | "secondary" | "destructive" | "outline"> =
  {
    pending: "secondary",
    paid: "default",
    rejected: "destructive",
    failed: "destructive",
  };

const PAYMENT_LABELS: Record<PaymentStatus, string> = {
  pending: "Awaiting confirmation",
  paid: "Paid",
  rejected: "Rejected",
  failed: "Failed",
};

export function ClassStatusBadge({ status }: { status: ClassStatus }) {
  return <StatusBadge variant={CLASS_VARIANTS[status]}>{CLASS_LABELS[status]}</StatusBadge>;
}

export function SubscriptionStatusBadge({
  status,
  className,
}: {
  status: SubscriptionStatus;
  className?: string;
}) {
  return (
    <StatusBadge variant={SUBSCRIPTION_VARIANTS[status]} className={className}>
      {SUBSCRIPTION_LABELS[status]}
    </StatusBadge>
  );
}

export function PaymentStatusBadge({ status }: { status: PaymentStatus }) {
  return <StatusBadge variant={PAYMENT_VARIANTS[status]}>{PAYMENT_LABELS[status]}</StatusBadge>;
}

const ACCESS_VARIANTS: Record<AccessStatus, "default" | "destructive"> = {
  active: "default",
  suspended: "destructive",
};

const ACCESS_LABELS: Record<AccessStatus, string> = {
  active: "Access active",
  suspended: "Access suspended",
};

/** Whether a live subscription's entitlements can be used right now. */
export function SubscriptionAccessBadge({
  status,
  className,
}: {
  status: AccessStatus;
  className?: string;
}) {
  return (
    <StatusBadge variant={ACCESS_VARIANTS[status]} className={className}>
      {ACCESS_LABELS[status]}
    </StatusBadge>
  );
}

const INVOICE_VARIANTS: Record<InvoiceStatus, "default" | "secondary" | "outline"> = {
  open: "secondary",
  paid: "default",
  void: "outline",
};

const INVOICE_LABELS: Record<InvoiceStatus, string> = {
  open: "Balance open",
  paid: "Paid in full",
  void: "Void",
};

export function InvoiceStatusBadge({
  status,
  className,
}: {
  status: InvoiceStatus;
  className?: string;
}) {
  return (
    <StatusBadge variant={INVOICE_VARIANTS[status]} className={className}>
      {INVOICE_LABELS[status]}
    </StatusBadge>
  );
}

const ASSESSMENT_VARIANTS: Record<
  AssessmentWindowState,
  "default" | "secondary" | "destructive" | "outline"
> = {
  draft: "outline",
  published: "secondary",
  closed: "secondary",
  archived: "outline",
  upcoming: "secondary",
  open: "default",
  expired: "outline",
};

const ASSESSMENT_LABELS: Record<AssessmentWindowState, string> = {
  draft: "Draft",
  published: "Published",
  closed: "Closed",
  archived: "Archived",
  upcoming: "Opens soon",
  open: "Open now",
  expired: "Closed",
};

const ATTEMPT_VARIANTS: Record<
  AttemptStatus,
  "default" | "secondary" | "destructive" | "outline"
> = {
  in_progress: "secondary",
  submitted: "secondary",
  marking_in_progress: "secondary",
  awaiting_review: "secondary",
  graded: "default",
  awaiting_publication: "default",
  returned: "default",
  returned_for_resubmission: "destructive",
  expired: "outline",
};

const ATTEMPT_LABELS: Record<AttemptStatus, string> = {
  in_progress: "In progress",
  submitted: "Awaiting marking",
  marking_in_progress: "Marking in progress",
  awaiting_review: "Awaiting review",
  graded: "Marked",
  awaiting_publication: "Awaiting publication",
  returned: "Returned",
  returned_for_resubmission: "Returned for resubmission",
  expired: "Expired",
};

export function AssessmentStatusBadge({ status }: { status: AssessmentWindowState }) {
  return <StatusBadge variant={ASSESSMENT_VARIANTS[status]}>{ASSESSMENT_LABELS[status]}</StatusBadge>;
}

export function AttemptStatusBadge({ status }: { status: AttemptStatus }) {
  return <StatusBadge variant={ATTEMPT_VARIANTS[status]}>{ATTEMPT_LABELS[status]}</StatusBadge>;
}

