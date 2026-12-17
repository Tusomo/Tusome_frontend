"use client";

/**
 * Direct-to-R2 upload engine.
 *
 * The browser asks the API to authorise an upload, PUTs the bytes straight into
 * storage (one signed PUT, or concurrency-limited multipart parts), then asks the
 * API to verify and record it. JWTs and bucket keys never reach this code: only
 * the short-lived signed URLs the API hands back.
 *
 * Everything here is transport. Authorisation, size caps, magic-byte checks and
 * record creation stay on the server.
 */
import { ApiRequestError, apiFetch } from "@/lib/api/client";
import type {
  UploadConfig,
  UploadPartInput,
  UploadPartsPayload,
  UploadPresignRequest,
  UploadSessionPayload,
} from "@/lib/api/types";

import {
  DirectUploadError,
  DirectUploadUnavailableError,
  UploadCancelledError,
  type DirectUploadOptions,
  type DirectUploadResult,
} from "./upload-types";

/* ---------------------------------------------------------------- the API */

export function fetchUploadConfig(signal?: AbortSignal): Promise<UploadConfig> {
  return apiFetch<UploadConfig>("/uploads/config/", { signal });
}

/** Authorise an upload; 503 means this deployment has no R2 credentials. */
export async function presignUpload(
  request: UploadPresignRequest,
  signal?: AbortSignal,
): Promise<UploadSessionPayload> {
  try {
    return await apiFetch<UploadSessionPayload>("/uploads/presign/", {
      method: "POST",
      body: request,
      signal,
    });
  } catch (error) {
    if (error instanceof ApiRequestError && error.status === 503) {
      throw new DirectUploadUnavailableError(error.message);
    }
    throw error;
  }
}

export function presignParts(
  uploadId: string,
  partNumbers: number[] | undefined,
  signal?: AbortSignal,
): Promise<UploadPartsPayload> {
  return apiFetch<UploadPartsPayload>("/uploads/multipart/part-urls/", {
    method: "POST",
    body: { upload_id: uploadId, part_numbers: partNumbers ?? [] },
    signal,
  });
}

export function completeUpload(
  uploadId: string,
  signal?: AbortSignal,
): Promise<UploadSessionPayload> {
  return apiFetch<UploadSessionPayload>("/uploads/complete/", {
    method: "POST",
    body: { upload_id: uploadId },
    signal,
  });
}

export function completeMultipartUpload(
  uploadId: string,
  parts: UploadPartInput[],
  signal?: AbortSignal,
): Promise<UploadSessionPayload> {
  return apiFetch<UploadSessionPayload>("/uploads/multipart/complete/", {
    method: "POST",
    body: { upload_id: uploadId, parts },
    signal,
  });
}

export function abortUpload(uploadId: string): Promise<UploadSessionPayload> {
  return apiFetch<UploadSessionPayload>(`/uploads/${uploadId}/abort/`, {
    method: "POST",
  });
}

/* ------------------------------------------------------------ the transport */

type PutOptions = {
  headers?: Record<string, string>;
  /** Signed URLs are absolute; R2 needs no credentials from the browser. */
  onProgress?: (loaded: number) => void;
  signal?: AbortSignal;
};

const MAX_ATTEMPTS = 3;

/**
 * Ceiling for one PUT attempt.
 *
 * A wedged connection fires neither `onerror` nor `onload`, so without this the
 * progress row sits at 0 % forever with nothing to report. Five minutes clears
 * the largest allowed document even on a slow uplink, and still ends an attempt
 * that is going nowhere.
 */
const PUT_TIMEOUT_MS = 5 * 60_000;

function delay(milliseconds: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}

/**
 * One presigned PUT with upload progress and cancellation.
 *
 * `fetch` cannot report upload progress and cannot be aborted while a body is
 * streaming, so this uses XHR deliberately.
 */
export function putBlob(url: string, blob: Blob, options: PutOptions = {}): Promise<string | null> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("PUT", url, true);
    xhr.timeout = PUT_TIMEOUT_MS;

    for (const [name, value] of Object.entries(options.headers ?? {})) {
      if (value) xhr.setRequestHeader(name, value);
    }

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) options.onProgress?.(event.loaded);
    };
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        // R2 exposes ETag only when the bucket's CORS rule lists it.
        resolve(xhr.getResponseHeader("ETag"));
        return;
      }
      reject(
        new DirectUploadError(
          `Storage rejected the upload (HTTP ${xhr.status}). Please try again.`,
          { retryable: xhr.status >= 500 || xhr.status === 429 },
        ),
      );
    };
    // `onerror` with status 0 means nothing reached storage: offline, DNS, or a
    // preflight the bucket refused. Direct uploads PUT from the browser, so a
    // CORS rule without `PUT` for this origin blocks every upload — say so,
    // because the browser itself only reports "failed to fetch".
    xhr.onerror = () =>
      reject(
        new DirectUploadError(
          "The browser could not reach storage — the request was blocked before it left the page. This usually means the storage bucket is missing a CORS rule that allows uploads from this site, so report it to an administrator.",
          { retryable: true },
        ),
      );
    xhr.ontimeout = () =>
      reject(new DirectUploadError("The upload timed out. Please try again.", { retryable: true }));
    xhr.onabort = () => reject(new UploadCancelledError());

    if (options.signal) {
      if (options.signal.aborted) {
        xhr.abort();
        return;
      }
      options.signal.addEventListener("abort", () => xhr.abort(), { once: true });
    }

    xhr.send(blob);
  });
}

/** Retry only what a retry can fix: network blips and 5xx responses. */
async function withRetries<T>(
  attempt: () => Promise<T>,
  { signal }: { signal?: AbortSignal } = {},
): Promise<T> {
  let lastError: unknown;
  for (let round = 0; round < MAX_ATTEMPTS; round += 1) {
    if (signal?.aborted) throw new UploadCancelledError();
    try {
      return await attempt();
    } catch (error) {
      if (error instanceof UploadCancelledError) throw error;
      const retryable =
        (error instanceof DirectUploadError && error.retryable) ||
        (error instanceof ApiRequestError && (error.status >= 500 || error.status === 429));
      if (!retryable || round === MAX_ATTEMPTS - 1) throw error;
      lastError = error;
      await delay(Math.min(500 * 2 ** round, 4_000));
    }
  }
  throw lastError ?? new DirectUploadError("The upload failed. Please try again.");
}

/* ----------------------------------------------------------- resume storage */

const RESUME_PREFIX = "smartrevision.upload.";

/** Enough to resume a multipart transfer after a reload or a dropped line. */
type MultipartResume = {
  uploadId: string;
  chunkSizeBytes: number;
  partCount: number;
  parts: UploadPartInput[];
  savedAt: number;
};

function fingerprint(file: File, purpose: string, resourceId?: string | null): string {
  return [purpose, resourceId ?? "-", file.name, file.size, file.lastModified].join(":");
}

function resumeStorage(): Storage | null {
  try {
    // Safari's private mode and some embedded webviews throw on access.
    return typeof window === "undefined" ? null : window.sessionStorage;
  } catch {
    return null;
  }
}

function readResume(key: string, maxAgeMs: number): MultipartResume | null {
  const store = resumeStorage();
  if (!store) return null;
  try {
    const raw = store.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as MultipartResume;
    if (!parsed?.uploadId || Date.now() - parsed.savedAt > maxAgeMs) {
      store.removeItem(key);
      return null;
    }
    return parsed;
  } catch {
    store.removeItem(key);
    return null;
  }
}

function writeResume(key: string, state: MultipartResume): void {
  const store = resumeStorage();
  if (!store) return;
  try {
    store.setItem(key, JSON.stringify(state));
  } catch {
    // A full or disabled store must never break an upload.
  }
}

function clearResume(key: string): void {
  try {
    resumeStorage()?.removeItem(key);
  } catch {
    // Ignore: nothing to clean up.
  }
}

/* ------------------------------------------------------------ orchestration */

type MultipartPlan = {
  uploadId: string;
  partCount: number;
  chunkSizeBytes: number;
  concurrency: number;
  done: UploadPartInput[];
};

/** Upload the missing parts with a small worker pool, reporting real bytes. */
async function runParts(
  file: File,
  plan: MultipartPlan,
  options: DirectUploadOptions,
  onPart: (parts: UploadPartInput[]) => void,
): Promise<UploadPartInput[]> {
  const finished = new Map(plan.done.map((part) => [part.part_number, part]));
  const missing = Array.from({ length: plan.partCount }, (_, index) => index + 1).filter(
    (number) => !finished.has(number),
  );
  if (missing.length === 0) {
    return [...finished.values()].sort((a, b) => a.part_number - b.part_number);
  }

  const loaded = new Map<number, number>();
  const report = () => {
    const uploaded = [...loaded.values()].reduce((total, value) => total + value, 0);
    options.onProgress?.(Math.min(uploaded, file.size), file.size);
  };

  const { parts } = await presignParts(plan.uploadId, missing, options.signal);
  const queue = [...parts];

  const worker = async () => {
    while (queue.length > 0) {
      const part = queue.shift();
      if (!part) return;
      const start = (part.part_number - 1) * plan.chunkSizeBytes;
      const blob = file.slice(start, Math.min(start + plan.chunkSizeBytes, file.size));

      const etag = await withRetries(
        () =>
          putBlob(part.url, blob, {
            onProgress: (value) => {
              loaded.set(part.part_number, value);
              report();
            },
            signal: options.signal,
          }),
        { signal: options.signal },
      );

      if (!etag) {
        throw new DirectUploadError(
          "Storage did not return an ETag for an uploaded part. Enable the ETag CORS header on the bucket, then retry.",
        );
      }

      loaded.set(part.part_number, blob.size);
      report();
      finished.set(part.part_number, {
        part_number: part.part_number,
        etag: etag.replace(/"/g, ""),
      });
      onPart([...finished.values()]);
    }
  };

  const workers = Array.from({ length: Math.min(plan.concurrency, queue.length) }, () => worker());
  await Promise.all(workers);

  if (finished.size !== plan.partCount) {
    throw new DirectUploadError(
      "Some parts did not upload. Retry the file to resume from the last successful chunk.",
      { retryable: true },
    );
  }
  return [...finished.values()].sort((a, b) => a.part_number - b.part_number);
}

/**
 * Upload one file and return its completed session.
 *
 * Multipart transfers resume from `sessionStorage`, so re-selecting the same
 * file after a reload or a dropped connection only sends the missing chunks.
 */
export async function uploadFileDirect(
  file: File,
  options: DirectUploadOptions,
): Promise<DirectUploadResult> {
  const config = options.config ?? (await fetchUploadConfig(options.signal));
  if (config.mode !== "direct") {
    throw new DirectUploadUnavailableError();
  }

  const key = `${RESUME_PREFIX}${fingerprint(file, options.purpose, options.resourceId)}`;
  const maxAgeMs = config.session_expiry_minutes * 60_000;
  const resumed = readResume(key, maxAgeMs);

  if (resumed) {
    try {
      const done = await runParts(
        file,
        {
          uploadId: resumed.uploadId,
          partCount: resumed.partCount,
          chunkSizeBytes: resumed.chunkSizeBytes,
          concurrency: config.max_concurrency,
          done: resumed.parts,
        },
        options,
        (parts) => writeResume(key, { ...resumed, parts, savedAt: Date.now() }),
      );
      const completed = await completeMultipartUpload(resumed.uploadId, done, options.signal);
      clearResume(key);
      return { uploadId: resumed.uploadId, session: completed, record: completed.record };
    } catch (error) {
      clearResume(key);
      if (error instanceof UploadCancelledError) throw error;
      // The stored session may have expired server-side; start a clean one.
    }
  }

  const session = await presignUpload(
    {
      purpose: options.purpose,
      resource_id: options.resourceId ?? null,
      filename: file.name,
      size_bytes: file.size,
      content_type: file.type ?? "",
      context: options.context ?? {},
    },
    options.signal,
  );

  if (session.mode === "multipart") {
    const plan: MultipartPlan = {
      uploadId: session.upload_id,
      partCount: session.part_count ?? 1,
      chunkSizeBytes: session.chunk_size_bytes ?? file.size,
      concurrency: session.max_concurrency ?? config.max_concurrency,
      done: [],
    };
    const persist = (parts: UploadPartInput[]) =>
      writeResume(key, {
        uploadId: plan.uploadId,
        chunkSizeBytes: plan.chunkSizeBytes,
        partCount: plan.partCount,
        parts,
        savedAt: Date.now(),
      });

    persist([]);
    const done = await runParts(file, plan, options, persist);
    const completed = await completeMultipartUpload(session.upload_id, done, options.signal);
    clearResume(key);
    return { uploadId: session.upload_id, session: completed, record: completed.record };
  }

  if (!session.upload_url) {
    throw new DirectUploadError("The API did not return an upload URL. Please try again.");
  }
  const uploadUrl = session.upload_url;

  await withRetries(
    () =>
      putBlob(uploadUrl, file, {
        headers: session.headers,
        onProgress: (value) => options.onProgress?.(Math.min(value, file.size), file.size),
        signal: options.signal,
      }),
    { signal: options.signal },
  );
  options.onProgress?.(file.size, file.size);

  const completed = await completeUpload(session.upload_id, options.signal);
  return { uploadId: session.upload_id, session: completed, record: completed.record };
}
