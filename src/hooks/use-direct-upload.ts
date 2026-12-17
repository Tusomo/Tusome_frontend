"use client";

import * as React from "react";

import { describeError } from "@/lib/api/client";
import type { UploadConfig, UploadPurpose } from "@/lib/api/types";
import { useUploadConfig } from "@/lib/query/uploads";
import { uploadFileDirect } from "@/lib/uploads/upload-service";
import {
  DirectUploadUnavailableError,
  UploadCancelledError,
  type DirectUploadResult,
  type UploadPhase,
  type UploadProgressItem,
} from "@/lib/uploads/upload-types";

const ACTIVE_PHASES: UploadPhase[] = ["queued", "presigning", "uploading", "completing"];

type DirectUploadHookOptions = {
  purpose: UploadPurpose;
  resourceId?: string | null;
  /** Sanitised server-side (title, kind, part). */
  context?: Record<string, unknown>;
  config?: UploadConfig;
};

function percentOf(uploadedBytes: number, sizeBytes: number): number {
  if (sizeBytes <= 0) return 0;
  return Math.min(100, Math.round((uploadedBytes / sizeBytes) * 100));
}

/**
 * Runs a queue of direct uploads with per-file progress and cancellation.
 *
 * Files are sent one at a time: a phone on a slow link gets smoother progress,
 * and a failure names the exact file instead of five at once. The returned
 * promise resolves with the completed sessions — staged purposes pass their
 * `uploadId`s to the domain endpoint, finalising purposes use `record`.
 */
export function useDirectUpload({
  purpose,
  resourceId,
  context,
  config,
}: DirectUploadHookOptions) {
  const [items, setItems] = React.useState<UploadProgressItem[]>([]);
  const controllers = React.useRef(new Map<string, AbortController>());
  const contextRef = React.useRef(context);
  // Cached for five minutes by React Query, so a five-file queue asks the API
  // once instead of once per file.
  const uploadConfig = useUploadConfig();
  const resolvedConfig = config ?? uploadConfig.data;

  React.useEffect(() => {
    // Effects run after the first upload click in practice, and the fallback
    // (the value captured at mount) is the same object anyway.
    contextRef.current = context;
  }, [context]);

  const update = React.useCallback(
    (id: string, patch: Partial<UploadProgressItem>) => {
      setItems((current) =>
        current.map((item) => {
          if (item.id !== id) return item;
          const uploadedBytes = patch.uploadedBytes ?? item.uploadedBytes;
          return {
            ...item,
            ...patch,
            uploadedBytes,
            percent: percentOf(uploadedBytes, item.sizeBytes),
          };
        }),
      );
    },
    [],
  );

  React.useEffect(
    () => () => {
      // Leaving the page mid-upload must not leave sockets open.
      controllers.current.forEach((controller) => controller.abort());
      controllers.current.clear();
    },
    [],
  );

  const cancel = React.useCallback((id: string) => {
    controllers.current.get(id)?.abort();
  }, []);

  const reset = React.useCallback(() => {
    setItems([]);
  }, []);

  const run = React.useCallback(
    async (files: File[]): Promise<DirectUploadResult[]> => {
      const queue = files.map((file, index) => ({
        id: `upload-${Date.now()}-${index}`,
        file,
      }));

      setItems(
        queue.map(({ id, file }) => ({
          id,
          filename: file.name,
          sizeBytes: file.size,
          uploadedBytes: 0,
          percent: 0,
          phase: "queued" as UploadPhase,
          error: null,
        })),
      );

      const results: DirectUploadResult[] = [];
      for (const [index, { id, file }] of queue.entries()) {
        const controller = new AbortController();
        controllers.current.set(id, controller);
        update(id, { phase: "presigning", error: null });

        try {
          const result = await uploadFileDirect(file, {
            purpose,
            resourceId: resourceId ?? null,
            context: contextRef.current ?? {},
            config: resolvedConfig,
            signal: controller.signal,
            onProgress: (uploadedBytes) => {
              update(id, { phase: "uploading", uploadedBytes });
            },
          });
          update(id, { phase: "done", uploadedBytes: file.size });
          results.push(result);
        } catch (error) {
          const cancelled =
            error instanceof UploadCancelledError || controller.signal.aborted;
          update(id, {
            phase: cancelled ? "cancelled" : "failed",
            error:
              cancelled || error instanceof DirectUploadUnavailableError
                ? null
                : describeError(error, "The upload failed. Please try again."),
          });
          // Nothing after the failure was attempted: do not leave those rows
          // "queued" forever, or the form stays disabled.
          const remaining = new Set(queue.slice(index + 1).map((entry) => entry.id));
          setItems((current) =>
            current.map((item) =>
              remaining.has(item.id) ? { ...item, phase: "cancelled" as UploadPhase } : item,
            ),
          );
          throw error;
        } finally {
          controllers.current.delete(id);
        }
      }

      return results;
    },
    [resolvedConfig, purpose, resourceId, update],
  );

  const isUploading = items.some((item) => ACTIVE_PHASES.includes(item.phase));

  return { items, run, cancel, reset, isUploading };
}
