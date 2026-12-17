"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { apiFetch } from "@/lib/api/client";
import type {
  LibraryItemDetail,
  LibraryItemSummary,
  LibraryStorageSummary,
  Paginated,
} from "@/lib/api/types";

import { queryKeys, toQueryString, type ListParams } from "./keys";

/* ------------------------------------------------------------------ reads */

export function useLibraryItems(params: ListParams = {}) {
  return useQuery({
    queryKey: queryKeys.library(params),
    queryFn: () =>
      apiFetch<Paginated<LibraryItemSummary>>(`/library/${toQueryString(params)}`),
  });
}

export function useLibraryItem(id: string) {
  return useQuery({
    queryKey: queryKeys.libraryItem(id),
    queryFn: () => apiFetch<LibraryItemDetail>(`/library/${id}/`),
    enabled: Boolean(id),
  });
}

export function useLibraryStorage() {
  return useQuery({
    queryKey: queryKeys.libraryStorage,
    queryFn: () => apiFetch<LibraryStorageSummary>("/library/storage/"),
  });
}

/* -------------------------------------------------------------- mutations */

/**
 * Refreshes every library view after a write.
 *
 * Exported because direct uploads write the row server-side while completing the
 * session, so the upload form invalidates instead of running a mutation hook.
 */
export function useLibraryInvalidation() {
  const queryClient = useQueryClient();
  return () => {
    queryClient.invalidateQueries({ queryKey: ["library"] });
    queryClient.invalidateQueries({ queryKey: ["library-item"] });
    queryClient.invalidateQueries({ queryKey: queryKeys.libraryStorage });
  };
}

export function useCreateLibraryItem() {
  const invalidate = useLibraryInvalidation();

  return useMutation({
    mutationFn: (form: FormData) =>
      apiFetch<LibraryItemDetail>("/library/create/", { method: "POST", body: form }),
    onSuccess: invalidate,
  });
}

export function useUpdateLibraryItem() {
  const invalidate = useLibraryInvalidation();

  return useMutation({
    mutationFn: ({ id, form }: { id: string; form: FormData }) =>
      apiFetch<LibraryItemDetail>(`/library/${id}/update/`, {
        method: "PATCH",
        body: form,
      }),
    onSuccess: invalidate,
  });
}

export function useDeleteLibraryItem() {
  const invalidate = useLibraryInvalidation();

  return useMutation({
    mutationFn: (id: string) =>
      apiFetch<null>(`/library/${id}/delete/`, { method: "DELETE" }),
    onSuccess: invalidate,
  });
}
