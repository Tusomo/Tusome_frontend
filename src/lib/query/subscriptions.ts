"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { apiFetch } from "@/lib/api/client";
import type {
  BillingCatalog,
  BillingConfigurationInput,
  BillingPeriod,
  BillingQuote,
  FinancialSummary,
  GatewayInstruction,
  InvoiceDetail,
  InvoiceSummary,
  MySubscription,
  Paginated,
  PartPaymentReport,
  PaymentReceipt,
  PaymentStatusSnapshot,
  PaymentSummary,
  PlanChangeTiming,
  PlanDetail,
  PlanSummary,
  SubscriptionDetail,
  SubscriptionSummary,
  TrialEnrollment,
  TrialEnrollmentDetail,
} from "@/lib/api/types";

import { queryKeys, toQueryString, type ListParams } from "./keys";

/* ------------------------------------------------------------------ reads */

export function usePlans(params: ListParams = {}) {
  return useQuery({
    queryKey: queryKeys.plans(params),
    queryFn: () => apiFetch<Paginated<PlanSummary>>(`/plans/${toQueryString(params)}`),
  });
}

export function usePlan(id: string) {
  return useQuery({
    queryKey: queryKeys.plan(id),
    queryFn: () => apiFetch<PlanDetail>(`/plans/${id}/`),
    enabled: Boolean(id),
  });
}

/** Priced subject catalogue plus the shared duration/part-payment rules. */
export function useBillingCatalog() {
  return useQuery({
    queryKey: queryKeys.billingCatalog,
    queryFn: () => apiFetch<BillingCatalog>("/billing/catalog/"),
  });
}

/** Admin view of the same configuration, including unpriced subjects. */
export function useBillingConfiguration() {
  return useQuery({
    queryKey: queryKeys.billingConfiguration,
    queryFn: () => apiFetch<BillingCatalog>("/billing/configuration/"),
  });
}

/**
 * Server-owned quote for a cart. Disabled for an empty cart, so the UI never
 * invents a zero total for a selection that has not been made.
 */
export function useBillingQuote(subjectIds: string[]) {
  const sorted = [...subjectIds].sort();
  return useQuery({
    queryKey: queryKeys.billingQuote(sorted),
    queryFn: () =>
      apiFetch<BillingQuote>("/billing/quote/", {
        method: "POST",
        body: { subjects: sorted },
      }),
    enabled: sorted.length > 0,
  });
}

export function useMySubscription() {
  return useQuery({
    queryKey: queryKeys.mySubscription,
    queryFn: () => apiFetch<MySubscription>("/subscriptions/me/"),
  });
}

export function useSubscriptions(params: ListParams = {}) {
  return useQuery({
    queryKey: queryKeys.subscriptions(params),
    queryFn: () =>
      apiFetch<Paginated<SubscriptionSummary>>(`/subscriptions/${toQueryString(params)}`),
  });
}

/** One subscription with its invoice and recent payments (console billing). */
export function useSubscription(id: string | null) {
  return useQuery({
    queryKey: queryKeys.subscription(id ?? ""),
    queryFn: () => apiFetch<SubscriptionDetail>(`/subscriptions/${id}/`),
    enabled: Boolean(id),
  });
}

export function useInvoices(params: ListParams = {}) {
  return useQuery({
    queryKey: queryKeys.invoices(params),
    queryFn: () => apiFetch<Paginated<InvoiceSummary>>(`/invoices/${toQueryString(params)}`),
  });
}

export function useInvoice(id: string | null) {
  return useQuery({
    queryKey: queryKeys.invoice(id ?? ""),
    queryFn: () => apiFetch<InvoiceDetail>(`/invoices/${id}/`),
    enabled: Boolean(id),
  });
}

/**
 * The plan a student already holds, so a grant can replace it deliberately
 * instead of being refused with a conflict.
 */
export function useStudentOpenSubscription(studentId: string) {
  const params = { user: studentId, open: "true", page_size: 5 };
  return useQuery({
    queryKey: queryKeys.subscriptions(params),
    queryFn: () =>
      apiFetch<Paginated<SubscriptionSummary>>(`/subscriptions/${toQueryString(params)}`),
    enabled: Boolean(studentId),
  });
}

export function usePayments(params: ListParams = {}) {
  return useQuery({
    queryKey: queryKeys.payments(params),
    queryFn: () => apiFetch<Paginated<PaymentSummary>>(`/payments/${toQueryString(params)}`),
  });
}

/* -------------------------------------------------------------- invalidation */

function useBillingInvalidation() {
  const queryClient = useQueryClient();
  return () => {
    queryClient.invalidateQueries({ queryKey: ["plans"] });
    queryClient.invalidateQueries({ queryKey: ["plan"] });
    queryClient.invalidateQueries({ queryKey: queryKeys.billingCatalog });
    queryClient.invalidateQueries({ queryKey: queryKeys.billingConfiguration });
    queryClient.invalidateQueries({ queryKey: ["billing-quote"] });
    queryClient.invalidateQueries({ queryKey: queryKeys.mySubscription });
    queryClient.invalidateQueries({ queryKey: ["subscriptions"] });
    queryClient.invalidateQueries({ queryKey: ["subscription"] });
    queryClient.invalidateQueries({ queryKey: ["invoices"] });
    queryClient.invalidateQueries({ queryKey: ["invoice"] });
    queryClient.invalidateQueries({ queryKey: ["payments"] });
    queryClient.invalidateQueries({ queryKey: ["classes"] });
    queryClient.invalidateQueries({ queryKey: queryKeys.dashboard });
    queryClient.invalidateQueries({ queryKey: queryKeys.notificationsUnread });
    queryClient.invalidateQueries({ queryKey: ["trials"] });
    queryClient.invalidateQueries({ queryKey: ["part-payment-report"] });
    queryClient.invalidateQueries({ queryKey: ["financial-summary"] });
  };
}

/* ---------------------------------------------------------------- mutations */

/** Update the singleton billing rules and/or the submitted package tiers. */
export function useUpdateBillingConfiguration() {
  const invalidate = useBillingInvalidation();
  return useMutation({
    mutationFn: (input: BillingConfigurationInput) =>
      apiFetch<BillingCatalog>("/billing/configuration/", {
        method: "PATCH",
        body: input,
      }),
    onSuccess: invalidate,
  });
}

export type PlanInput = {
  name: string;
  code: string;
  description: string;
  billing_period: BillingPeriod;
  duration_days: number;
  price_amount: string;
  currency: string;
  /** How many subjects the plan covers; `null` covers every subject. */
  subject_limit: number | null;
  trial_days: number;
  is_active: boolean;
  is_featured: boolean;
  order: number;
  entitlements: {
    key: string;
    label: string;
    limit_value: number | null;
    period: "month" | "total";
  }[];
};

export function useCreatePlan() {
  const invalidate = useBillingInvalidation();
  return useMutation({
    mutationFn: (input: PlanInput) =>
      apiFetch<PlanDetail>("/plans/create/", { method: "POST", body: input }),
    onSuccess: invalidate,
  });
}

export function useUpdatePlan() {
  const invalidate = useBillingInvalidation();
  return useMutation({
    mutationFn: ({ id, ...input }: Partial<PlanInput> & { id: string }) =>
      apiFetch<PlanDetail>(`/plans/${id}/update/`, { method: "PATCH", body: input }),
    onSuccess: invalidate,
  });
}

export function useDeletePlan() {
  const invalidate = useBillingInvalidation();
  return useMutation({
    mutationFn: (id: string) =>
      apiFetch<{ id: string }>(`/plans/${id}/delete/`, { method: "DELETE" }),
    onSuccess: invalidate,
  });
}

export type StartSubscriptionInput = {
  /** Subject cart; prices are looked up on the server. */
  subjects: string[];
  /** Legacy plan id; new checkout never sends this. */
  plan?: string;
};

export function useStartSubscription() {
  const invalidate = useBillingInvalidation();
  return useMutation({
    mutationFn: (input: StartSubscriptionInput) =>
      apiFetch<SubscriptionDetail>("/subscriptions/create/", {
        method: "POST",
        body: input,
      }),
    onSuccess: invalidate,
  });
}

export type AdminGrantInput = {
  /** Student who receives the subscription. */
  student: string;
  /** Subject cart; prices are looked up on the server. */
  subjects: string[];
  /** Legacy plan id; the console never sends this. */
  plan?: string;
  /** Cancel the student's open subscription and create this one instead. */
  replace?: boolean;
};

/**
 * Administrators grant a plan without the student going through checkout.
 * Requires `subscriptions.admin_create` on the backend (administrators and above).
 */
export function useAdminGrantSubscription() {
  const invalidate = useBillingInvalidation();
  return useMutation({
    mutationFn: (input: AdminGrantInput) =>
      apiFetch<SubscriptionDetail>("/subscriptions/admin-create/", {
        method: "POST",
        body: input,
      }),
    onSuccess: invalidate,
  });
}

export function useUpdateSubscriptionSubjects() {
  const invalidate = useBillingInvalidation();
  return useMutation({
    mutationFn: ({ id, subjects }: { id: string; subjects: string[] }) =>
      apiFetch<SubscriptionDetail>(`/subscriptions/${id}/subjects/`, {
        method: "POST",
        body: { subjects },
      }),
    onSuccess: invalidate,
  });
}

/**
 * Ends a subscription.
 *
 * `immediate` ends access now (no refund of the running period); without it the
 * subscription simply stops renewing and the student keeps the period they paid
 * for. A running trial ignores the flag: there is no paid period to run out, so
 * the API ends it now either way.
 */
export function useCancelSubscription() {
  const invalidate = useBillingInvalidation();
  return useMutation({
    mutationFn: ({
      id,
      reason,
      immediate = false,
    }: {
      id: string;
      reason?: string;
      immediate?: boolean;
    }) =>
      apiFetch<SubscriptionDetail>(`/subscriptions/${id}/cancel/`, {
        method: "POST",
        body: { reason: reason ?? "", immediate },
      }),
    onSuccess: invalidate,
  });
}

export type ChangePlanInput = {
  id: string;
  plan: string;
  effective: PlanChangeTiming;
};

export function useChangePlan() {
  const invalidate = useBillingInvalidation();
  return useMutation({
    mutationFn: ({ id, ...input }: ChangePlanInput) =>
      apiFetch<SubscriptionDetail>(`/subscriptions/${id}/change-plan/`, {
        method: "POST",
        body: input,
      }),
    onSuccess: invalidate,
  });
}

/* ------------------------------------------------------------ online payments */

export type GatewayInitiateInput = {
  subscription: string;
  /** Mobile money is the only method the gateway collects. */
  method: "mobile_money";
  /** Wallet that receives the prompt. */
  phone_number?: string;
  /**
   * Ask to pay the configured deposit instead of the full price. Ignored when
   * the subscription already owes a balance: that balance is collected exactly.
   */
  part_payment?: boolean;
};

/** Asks the provider to collect the plan price for a subscription. */
export function useInitiateGatewayPayment() {
  const invalidate = useBillingInvalidation();
  return useMutation({
    mutationFn: (input: GatewayInitiateInput) =>
      apiFetch<GatewayInstruction>("/payments/gateway/initiate/", {
        method: "POST",
        body: input,
      }),
    onSuccess: invalidate,
  });
}

/** Polls a gateway collection while it is still pending. */
export function usePaymentStatus(id: string | null, enabled = true) {
  return useQuery({
    queryKey: queryKeys.paymentStatus(id ?? ""),
    queryFn: () => apiFetch<PaymentStatusSnapshot>(`/payments/${id}/status/`),
    enabled: Boolean(id) && enabled,
    refetchInterval: (query) => (query.state.data?.status === "pending" ? 2000 : false),
  });
}

/** Asks the provider for the truth instead of waiting for the next poll. */
export function useRefreshGatewayPayment(id: string) {
  const queryClient = useQueryClient();
  const invalidate = useBillingInvalidation();
  return useMutation({
    mutationFn: () =>
      apiFetch<PaymentStatusSnapshot>(`/payments/${id}/refresh/`, { method: "POST" }),
    onSuccess: (snapshot) => {
      queryClient.setQueryData(queryKeys.paymentStatus(id), snapshot);
      invalidate();
    },
  });
}

/** Loads the printable receipt only once the caller opens it. */
export function usePaymentReceipt(id: string | null, enabled = true) {
  return useQuery({
    queryKey: queryKeys.paymentReceipt(id ?? ""),
    queryFn: () => apiFetch<PaymentReceipt>(`/payments/${id}/receipt/`),
    enabled: Boolean(id) && enabled,
  });
}

/** Aggregated collected and pending totals for the admin reports page. */
export function useFinancialSummary(params: ListParams = {}) {
  return useQuery({
    queryKey: queryKeys.financialSummary(params),
    queryFn: () =>
      apiFetch<FinancialSummary>(`/payments/reports/summary/${toQueryString(params)}`),
  });
}

/** One row per student still owing money, for the reports table and CSV. */
export function useOutstandingReport(params: ListParams = {}) {
  return useQuery({
    queryKey: queryKeys.partPaymentReport(params),
    queryFn: () =>
      apiFetch<PartPaymentReport>(`/payments/reports/outstanding/${toQueryString(params)}`),
  });
}

/* ---------------------------------------------------------------- free trials */

/** The console's trial ledger, filterable by lifecycle and student. */
export function useTrials(params: ListParams = {}) {
  return useQuery({
    queryKey: queryKeys.trials(params),
    queryFn: () => apiFetch<Paginated<TrialEnrollment>>(`/subscriptions/trials/${toQueryString(params)}`),
  });
}

/** A student starts the one-time trial for the subjects they picked. */
export function useStartTrial() {
  const invalidate = useBillingInvalidation();
  return useMutation({
    mutationFn: (subjects: string[]) =>
      apiFetch<TrialEnrollmentDetail>("/subscriptions/trial/", {
        method: "POST",
        body: { subjects },
      }),
    onSuccess: invalidate,
  });
}
