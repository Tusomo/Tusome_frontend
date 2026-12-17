"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { apiFetch } from "@/lib/api/client";
import type {
  AnnotationGeometry,
  AnnotationKind,
  AnnotationStyle,
  MarkingQueueRow,
  MarkingSaveInput,
  MarkingSummary,
  MarkingWorkspace,
  Paginated,
  SubmissionAnnotation,
} from "@/lib/api/types";

import { queryKeys, toQueryString, type ListParams } from "./keys";

/* ------------------------------------------------------------------ reads */

export function useMarkingSummary() {
  return useQuery({
    queryKey: queryKeys.markingSummary,
    queryFn: () => apiFetch<MarkingSummary>("/marking/summary/"),
  });
}

export function useMarkingQueue(params: ListParams = {}, enabled = true) {
  return useQuery({
    queryKey: queryKeys.markingQueue(params),
    queryFn: () =>
      apiFetch<Paginated<MarkingQueueRow>>(`/marking/${toQueryString(params)}`),
    enabled,
  });
}

/** The workspace payload also opens (or resumes) the marker's session. */
export function useMarkingWorkspace(attemptId: string) {
  return useQuery({
    queryKey: queryKeys.markingWorkspace(attemptId),
    queryFn: () => apiFetch<MarkingWorkspace>(`/marking/${attemptId}/`),
    enabled: Boolean(attemptId),
  });
}

/* ----------------------------------------------------------------- writes */

function useMarkingInvalidation(attemptId: string) {
  const queryClient = useQueryClient();
  return () => {
    queryClient.invalidateQueries({ queryKey: ["marking-queue"] });
    queryClient.invalidateQueries({ queryKey: queryKeys.markingSummary });
    queryClient.invalidateQueries({ queryKey: ["marking-workspace"] });
    queryClient.invalidateQueries({ queryKey: queryKeys.attempt(attemptId) });
    queryClient.invalidateQueries({ queryKey: ["attempts"] });
    queryClient.invalidateQueries({ queryKey: ["assessment-submissions"] });
    queryClient.invalidateQueries({ queryKey: ["results"] });
    queryClient.invalidateQueries({ queryKey: queryKeys.dashboard });
  };
}

export function useSaveMarking(attemptId: string) {
  const queryClient = useQueryClient();
  const invalidate = useMarkingInvalidation(attemptId);
  return useMutation({
    mutationFn: (input: MarkingSaveInput) =>
      apiFetch<MarkingWorkspace>(`/marking/${attemptId}/marks/`, {
        method: "POST",
        body: input,
      }),
    onSuccess: (data) => {
      queryClient.setQueryData(queryKeys.markingWorkspace(attemptId), data);
      invalidate();
    },
  });
}

export type AnnotationInput = {
  kind: AnnotationKind;
  style?: AnnotationStyle;
  geometry: AnnotationGeometry;
  page_number?: number;
  answer?: string | null;
  file?: string | null;
  text?: string;
  marks_delta?: number | null;
  is_visible_to_student?: boolean;
};

export function useCreateAnnotation(attemptId: string) {
  const invalidate = useMarkingInvalidation(attemptId);
  return useMutation({
    mutationFn: (input: AnnotationInput) =>
      apiFetch<SubmissionAnnotation>(`/marking/${attemptId}/annotations/`, {
        method: "POST",
        body: input,
      }),
    onSuccess: invalidate,
  });
}

export function useUpdateAnnotation(attemptId: string) {
  const invalidate = useMarkingInvalidation(attemptId);
  return useMutation({
    mutationFn: ({ annotationId, ...input }: Partial<AnnotationInput> & { annotationId: string }) =>
      apiFetch<SubmissionAnnotation>(`/marking/annotations/${annotationId}/`, {
        method: "PATCH",
        body: input,
      }),
    onSuccess: invalidate,
  });
}

export function useDeleteAnnotation(attemptId: string) {
  const invalidate = useMarkingInvalidation(attemptId);
  return useMutation({
    mutationFn: (annotationId: string) =>
      apiFetch<null>(`/marking/annotations/${annotationId}/`, { method: "DELETE" }),
    onSuccess: invalidate,
  });
}
