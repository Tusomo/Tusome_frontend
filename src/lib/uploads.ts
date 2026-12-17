/**
 * Upload limits quoted by the tutor-facing screens.
 *
 * The browser mirror of the API's document cap: ``NEXT_PUBLIC_UPLOAD_MAX_DOCUMENT_MB``
 * is inlined at build time (compose builds the web image with the same value as
 * the backend ``UPLOAD_MAX_DOCUMENT_MB``), so an oversized scan is rejected
 * before it is streamed to the API. The server stays the authority — its
 * validation message is shown verbatim when the two ever disagree.
 *
 * Mirrors ``backend/apps/resources/validators.py``: documents use the
 * configurable cap, images 5 MiB and audio/video 200 MiB.
 */
function positiveNumber(raw: string | undefined, fallback: number): number {
  const parsed = Number(raw ?? "");
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

const MB = 1024 * 1024;

export const MAX_DOCUMENT_MB = positiveNumber(
  process.env.NEXT_PUBLIC_UPLOAD_MAX_DOCUMENT_MB,
  50,
);
export const MAX_VIDEO_MB = 200;
export const MAX_IMAGE_MB = 5;

export const MAX_DOCUMENT_BYTES = MAX_DOCUMENT_MB * MB;
export const MAX_VIDEO_BYTES = MAX_VIDEO_MB * MB;
export const MAX_IMAGE_BYTES = MAX_IMAGE_MB * MB;

const VIDEO_EXTENSIONS = new Set(["mp4", "webm", "mov", "m4v"]);
const IMAGE_EXTENSIONS = new Set(["png", "jpg", "jpeg", "webp"]);

/** The API's size limit for this file, chosen by extension like the validator. */
export function uploadLimitBytes(file: File): number {
  const extension = file.name.split(".").pop()?.toLowerCase() ?? "";
  if (VIDEO_EXTENSIONS.has(extension)) return MAX_VIDEO_BYTES;
  if (IMAGE_EXTENSIONS.has(extension)) return MAX_IMAGE_BYTES;
  return MAX_DOCUMENT_BYTES;
}

/** ``38.5 MB`` — matches the wording of the API's validation message. */
export function formatFileSize(bytes: number): string {
  let size = bytes;
  for (const unit of ["B", "KB", "MB", "GB"]) {
    if (size < 1024 || unit === "GB") {
      return unit === "B" ? `${size.toFixed(0)} B` : `${size.toFixed(1)} ${unit}`;
    }
    size /= 1024;
  }
  return `${size.toFixed(1)} GB`;
}

/** e.g. ``PDF, DOC or DOCX · up to 50 MB``. */
export const DOCUMENT_UPLOAD_LABEL = `PDF, DOC or DOCX · up to ${MAX_DOCUMENT_MB} MB`;

/** e.g. ``Up to 50 MB per document and 200 MB per video.`` */
export const RESOURCE_UPLOAD_HINT = `Up to ${MAX_DOCUMENT_MB} MB per document and ${MAX_VIDEO_MB} MB per video.`;

/** Default dropzone hint, covering every accepted kind. */
export const DROPZONE_UPLOAD_HINT = `Documents up to ${MAX_DOCUMENT_MB} MB, images up to ${MAX_IMAGE_MB} MB, audio or video up to ${MAX_VIDEO_MB} MB.`;
