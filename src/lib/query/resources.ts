"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { apiFetch } from "@/lib/api/client";
import type {
  BookmarkState,
  Paginated,
  ResourceContentType,
  ResourceDetail,
  ResourceSummary,
} from "@/lib/api/types";

import { queryKeys, toQueryString, type ListParams } from "./keys";

/* ------------------------------------------------------------------ reads */

export function useResources(params: ListParams = {}) {
  return useQuery({
    queryKey: queryKeys.resources(params),
    queryFn: () =>
      apiFetch<Paginated<ResourceSummary>>(`/resources/${toQueryString(params)}`),
  });
}

export function useResource(id: string) {
  return useQuery({
    queryKey: queryKeys.resource(id),
    queryFn: () => apiFetch<ResourceDetail>(`/resources/${id}/`),
    enabled: Boolean(id),
  });
}

/* -------------------------------------------------------------- mutations */

export function useToggleBookmark() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (resourceId: string) =>
      apiFetch<BookmarkState>(`/resources/${resourceId}/bookmark/`, { method: "POST" }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboard });
      queryClient.invalidateQueries({ queryKey: ["resources"] });
    },
  });
}

function useResourceInvalidation() {
  const queryClient = useQueryClient();
  return () => {
    queryClient.invalidateQueries({ queryKey: ["resources"] });
    queryClient.invalidateQueries({ queryKey: ["resource"] });
    queryClient.invalidateQueries({ queryKey: queryKeys.dashboard });
    queryClient.invalidateQueries({ queryKey: ["activity"] });
  };
}

export type ResourceUploadInput = FormData;

/** JSON shape used when the browser already PUT the files into storage. */
export type ResourceCreatePayload = {
  subject: string;
  topic: string;
  /** Class level id; required on create. Updates may send "" to clear it. */
  level: string;
  title: string;
  description?: string;
  content_type?: ResourceContentType;
  external_url?: string;
  submit?: boolean;
  /** Completed direct uploads; the API claims them in order. */
  upload_ids?: string[];
};

export type ResourceUpdatePayload = Partial<Omit<ResourceCreatePayload, "submit">>;

export function useCreateResource() {
  const invalidate = useResourceInvalidation();

  return useMutation({
    mutationFn: (input: ResourceUploadInput | ResourceCreatePayload) =>
      apiFetch<ResourceDetail>("/resources/create/", { method: "POST", body: input }),
    onSuccess: invalidate,
  });
}

export function useUpdateResource() {
  const invalidate = useResourceInvalidation();

  return useMutation({
    mutationFn: ({ id, form }: { id: string; form: FormData | ResourceUpdatePayload }) =>
      apiFetch<ResourceDetail>(`/resources/${id}/update/`, { method: "PATCH", body: form }),
    onSuccess: invalidate,
  });
}

export function useSubmitResource() {
  const invalidate = useResourceInvalidation();

  return useMutation({
    mutationFn: (id: string) =>
      apiFetch<ResourceDetail>(`/resources/${id}/submit/`, { method: "POST" }),
    onSuccess: invalidate,
  });
}

export type ReviewResourceInput = {
  id: string;
  action: "publish" | "reject" | "unpublish";
  note?: string;
};

export function useReviewResource() {
  const invalidate = useResourceInvalidation();

  return useMutation({
    mutationFn: ({ id, action, note }: ReviewResourceInput) =>
      apiFetch<ResourceDetail>(`/resources/${id}/review/`, {
        method: "POST",
        body: { action, note: note ?? "" },
      }),
    onSuccess: invalidate,
  });
}

export function useDeleteResource() {
  const invalidate = useResourceInvalidation();

  return useMutation({
    mutationFn: (id: string) =>
      apiFetch<null>(`/resources/${id}/delete/`, { method: "DELETE" }),
    onSuccess: invalidate,
  });
}
