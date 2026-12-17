/**
 * Client-side types for the direct upload engine.
 *
 * Wire contracts live in `lib/api/types.ts` (they mirror the Django
 * serializers); this module only describes browser state that never reaches
 * the API.
 */
import type {
  UploadConfig,
  UploadPurpose,
  UploadRecord,
  UploadSessionPayload,
} from "@/lib/api/types";

/** Where one file is in the pipeline. */
export type UploadPhase =
  | "queued"
  | "presigning"
  | "uploading"
  | "completing"
  | "done"
  | "failed"
  | "cancelled";

/** One row in the progress list: everything the UI needs to be honest. */
export type UploadProgressItem = {
  /** Stable React key; not the server id. */
  id: string;
  filename: string;
  sizeBytes: number;
  uploadedBytes: number;
  percent: number;
  phase: UploadPhase;
  error: string | null;
};

export type DirectUploadOptions = {
  purpose: UploadPurpose;
  /** Target record the upload belongs to (class, assessment, question, …). */
  resourceId?: string | null;
  /** Sanitised server-side: titles, kinds, parts. */
  context?: Record<string, unknown>;
  /** Skip the `/uploads/config/` round-trip when the caller already has it. */
  config?: UploadConfig;
  signal?: AbortSignal;
  onProgress?: (uploadedBytes: number, totalBytes: number) => void;
};

export type DirectUploadResult = {
  uploadId: string;
  session: UploadSessionPayload;
  /** Present for purposes that finalise on complete (handout, assessment). */
  record?: UploadRecord;
};

/** Base class so callers can branch on one type. */
export class DirectUploadError extends Error {
  readonly retryable: boolean;

  constructor(message: string, { retryable = false }: { retryable?: boolean } = {}) {
    super(message);
    this.name = "DirectUploadError";
    this.retryable = retryable;
  }
}

/** The API has no R2 credentials: callers must fall back to a proxied POST. */
export class DirectUploadUnavailableError extends DirectUploadError {
  constructor(message = "Direct uploads are not configured on this deployment.") {
    super(message);
    this.name = "DirectUploadUnavailableError";
  }
}

/** The user (or a route change) cancelled the transfer. */
export class UploadCancelledError extends DirectUploadError {
  constructor(message = "The upload was cancelled.") {
    super(message);
    this.name = "UploadCancelledError";
  }
}
