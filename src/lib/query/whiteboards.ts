"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { apiFetch } from "@/lib/api/client";
import type {
  Paginated,
  WhiteboardAsset,
  WhiteboardDetail,
  WhiteboardScene,
  WhiteboardSummary,
} from "@/lib/api/types";

import { queryKeys, toQueryString, type ListParams } from "./keys";

type WhiteboardUpdate = {
  title?: string;
  description?: string;
  scene_data?: WhiteboardScene;
};

/* ------------------------------------------------------------------ reads */

export function useWhiteboards(params: ListParams = {}) {
  return useQuery({
    queryKey: queryKeys.whiteboards(params),
    queryFn: () =>
      apiFetch<Paginated<WhiteboardSummary>>(`/whiteboards/${toQueryString(params)}`),
  });
}

export function useWhiteboard(id: string) {
  return useQuery({
    queryKey: queryKeys.whiteboard(id),
    queryFn: () => apiFetch<WhiteboardDetail>(`/whiteboards/${id}/`),
    enabled: Boolean(id),
  });
}

/* -------------------------------------------------------------- mutations */

function useWhiteboardInvalidation() {
  const queryClient = useQueryClient();

  return (whiteboard?: WhiteboardDetail) => {
    queryClient.invalidateQueries({ queryKey: ["whiteboards"] });
    queryClient.invalidateQueries({ queryKey: ["whiteboard"] });
    if (whiteboard) {
      queryClient.setQueryData(queryKeys.whiteboard(whiteboard.id), whiteboard);
    }
  };
}

export function useCreateWhiteboard() {
  const invalidate = useWhiteboardInvalidation();

  return useMutation({
    mutationFn: (payload: { title?: string; description?: string }) =>
      apiFetch<WhiteboardDetail>("/whiteboards/create/", {
        method: "POST",
        body: payload,
      }),
    onSuccess: (whiteboard) => invalidate(whiteboard),
  });
}

export function useUpdateWhiteboard() {
  const invalidate = useWhiteboardInvalidation();

  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: WhiteboardUpdate }) =>
      apiFetch<WhiteboardDetail>(`/whiteboards/${id}/update/`, {
        method: "PATCH",
        body: payload,
      }),
    onSuccess: (whiteboard) => invalidate(whiteboard),
  });
}

/**
 * Persists the canvas. Kept separate from rename/description edits so the studio
 * can debounce scene writes without touching the rest of the form state.
 */
export function useSaveWhiteboardScene() {
  const invalidate = useWhiteboardInvalidation();

  return useMutation({
    mutationFn: ({ id, scene }: { id: string; scene: WhiteboardScene }) =>
      apiFetch<WhiteboardDetail>(`/whiteboards/${id}/update/`, {
        method: "PATCH",
        body: { scene_data: scene },
      }),
    onSuccess: (whiteboard) => invalidate(whiteboard),
  });
}

export function useDeleteWhiteboard() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) =>
      apiFetch<null>(`/whiteboards/${id}/delete/`, { method: "DELETE" }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["whiteboards"] });
      queryClient.invalidateQueries({ queryKey: ["whiteboard"] });
    },
  });
}

export function useUploadWhiteboardAsset() {
  const invalidate = useWhiteboardInvalidation();

  return useMutation({
    mutationFn: ({ id, file }: { id: string; file: File }) => {
      const form = new FormData();
      form.set("file", file);
      return apiFetch<WhiteboardAsset>(`/whiteboards/${id}/assets/`, {
        method: "POST",
        body: form,
      });
    },
    onSuccess: () => invalidate(),
  });
}

export function useSaveWhiteboardExport() {
  const invalidate = useWhiteboardInvalidation();

  return useMutation({
    mutationFn: ({
      id,
      file,
      format,
    }: {
      id: string;
      file: File;
      format: "png" | "svg" | "json";
    }) => {
      const form = new FormData();
      form.set("file", file);
      form.set("format", format);
      return apiFetch<WhiteboardAsset>(`/whiteboards/${id}/export/`, {
        method: "POST",
        body: form,
      });
    },
    onSuccess: () => invalidate(),
  });
}
