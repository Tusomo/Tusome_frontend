"use client";

import { useMutation, useQuery } from "@tanstack/react-query";

import type { UploadSessionPayload } from "@/lib/api/types";
import { abortUpload, fetchUploadConfig } from "@/lib/uploads/upload-service";

import { queryKeys } from "./keys";

/**
 * Deployment capability: `direct` (signed R2 uploads) or `proxy` (multipart
 * POSTs through the API). Cached for five minutes — it only changes on deploy.
 */
export function useUploadConfig() {
  return useQuery({
    queryKey: queryKeys.uploadConfig,
    queryFn: ({ signal }) => fetchUploadConfig(signal),
    staleTime: 5 * 60_000,
  });
}

/** Explicitly abandon a session; the API also sweeps them lazily. */
export function useAbortUpload() {
  return useMutation<UploadSessionPayload, unknown, string>({
    mutationFn: (uploadId) => abortUpload(uploadId),
  });
}
