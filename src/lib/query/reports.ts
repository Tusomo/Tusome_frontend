"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { apiFetch } from "@/lib/api/client";
import type {
  DashboardPayload,
  OverviewReport,
  Paginated,
  TutorSummary,
  UserDetail,
} from "@/lib/api/types";

import { queryKeys, toQueryString, type ListParams } from "./keys";

/**
 * The signed-in user's dashboard.
 *
 * Consoles that show live classroom state pass `refetchInterval` so a session
 * that starts while the page is open appears without a manual reload.
 */
export function useDashboard(options: { refetchInterval?: number } = {}) {
  return useQuery({
    queryKey: queryKeys.dashboard,
    queryFn: () => apiFetch<DashboardPayload>("/reports/me/"),
    refetchInterval: options.refetchInterval,
  });
}

export function useOverviewReport() {
  return useQuery({
    queryKey: queryKeys.dashboard,
    queryFn: () => apiFetch<OverviewReport>("/reports/overview/"),
  });
}

export function useTutorDirectory(params: ListParams = {}) {
  return useQuery({
    queryKey: queryKeys.tutors(params),
    queryFn: () => apiFetch<TutorSummary[]>(`/reports/tutors/${toQueryString(params)}`),
  });
}

export function useActivityFeed(params: ListParams = {}) {
  return useQuery({
    queryKey: queryKeys.activity(params),
    queryFn: () =>
      apiFetch<Paginated<DashboardActivity>>(`/activity/${toQueryString(params)}`),
  });
}

export type DashboardActivity = {
  id: string;
  actor: { id: string; email: string; full_name: string } | null;
  action: string;
  action_label: string;
  message: string;
  created_at: string;
};

export type ReviewTutorInput = {
  tutorId: string;
  decision: "approved" | "rejected";
  note?: string;
};

export function useReviewTutor() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ tutorId, decision, note }: ReviewTutorInput) =>
      apiFetch<UserDetail>(`/tutors/${tutorId}/review/`, {
        method: "POST",
        body: { decision, note: note ?? "" },
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["tutors"] });
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboard });
      queryClient.invalidateQueries({ queryKey: ["activity"] });
    },
  });
}
