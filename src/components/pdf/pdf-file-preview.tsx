"use client";

import { Eye } from "lucide-react";
import * as React from "react";

import { PDFPreviewDialog } from "@/components/pdf/pdf-preview-dialog";
import { Button } from "@/components/ui/button";
import { resolveMediaUrl } from "@/lib/api/client";
import type { LibraryItemSummary } from "@/lib/api/types";
import { usePastPaper } from "@/lib/query/assessments";
import { useLibraryItem } from "@/lib/query/library";

/**
 * True when the reader can render this file.
 *
 * Some uploads are stored as `application/octet-stream`, so a `.pdf` filename is
 * accepted as a fallback; every other concrete MIME type is rejected.
 */
export function isPdfFile(mimeType?: string | null, name?: string | null): boolean {
  if (mimeType === "application/pdf") return true;
  if (mimeType && mimeType !== "application/octet-stream") return false;
  return Boolean(name && /\.pdf$/i.test(name));
}

/**
 * Accepts what the API hands back (`/media/…`), an already-resolved
 * `/api/media/…` path, or a signed storage URL.
 */
function toFileUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  if (url.startsWith("/api/media/")) return url;
  return resolveMediaUrl(url);
}

type TriggerProps = Omit<React.ComponentProps<typeof Button>, "children" | "asChild"> & {
  /** Visible text; the eye icon is added for you. */
  label?: string;
};

/**
 * The trigger must be a transparent pass-through: `DialogTrigger asChild` clones
 * this element and merges `onClick`, `ref` and the aria attributes onto it, so
 * anything swallowed here means the reader never opens.
 */
function PreviewTrigger({
  label = "Preview",
  variant = "outline",
  size = "sm",
  ...rest
}: TriggerProps) {
  return (
    <Button type="button" variant={variant} size={size} {...rest}>
      <Eye className="size-4" aria-hidden />
      {label}
    </Button>
  );
}

type PDFPreviewButtonProps = TriggerProps & {
  fileUrl: string | null | undefined;
  title: string;
  description?: string;
};

/**
 * Opens a stored file in the full-screen reader. Renders nothing when there is
 * no URL to read, so callers can drop it in unconditionally.
 */
export function PDFPreviewButton({
  fileUrl,
  title,
  description,
  ...trigger
}: PDFPreviewButtonProps) {
  const url = toFileUrl(fileUrl);
  if (!url) return null;

  return (
    <PDFPreviewDialog
      title={title}
      description={description}
      fileUrl={url}
      trigger={<PreviewTrigger {...trigger} />}
    />
  );
}

type PastPaperPreviewButtonProps = TriggerProps & {
  paperId: string;
  title: string;
  description?: string;
  /** False when the paper has no uploaded document yet. */
  hasFiles?: boolean;
};

/**
 * Past papers only expose their document through the detail payload, so the
 * signed URL is fetched when the reader opens rather than kept from the list.
 */
export function PastPaperPreviewButton({
  paperId,
  title,
  description,
  hasFiles = true,
  label = "Read paper",
  variant = "default",
  ...rest
}: PastPaperPreviewButtonProps) {
  const [open, setOpen] = React.useState(false);
  const detail = usePastPaper(open ? paperId : "");
  const file = detail.data?.files.find((entry) => entry.is_primary) ?? detail.data?.files[0];

  /**
   * The list payload only carries `files_count`, so the MIME type is unknown
   * until the detail request resolves: `null` means "not known yet".
   */
  const readable = file ? isPdfFile(file.mime_type, file.original_name) : null;
  const notReadable = readable === false;

  return (
    <PDFPreviewDialog
      open={open}
      onOpenChange={setOpen}
      title={title}
      description={description}
      fileUrl={notReadable ? null : toFileUrl(file?.url)}
      isPreparing={open && detail.isPending}
      unavailable={
        notReadable
          ? {
              title: "This file can't be previewed",
              description:
                "Only PDF documents open in the console. Download this paper to read it in Word or another app.",
            }
          : undefined
      }
      trigger={
        <PreviewTrigger
          {...rest}
          label={
            !hasFiles ? "No paper uploaded" : notReadable ? "Can't preview this file" : label
          }
          title={
            !hasFiles
              ? "This past paper has no stored PDF yet."
              : notReadable
                ? "This document is not a PDF, so the console cannot render it. Download it instead."
                : undefined
          }
          variant={variant}
          disabled={!hasFiles}
        />
      }
    />
  );
}

type LibraryItemPreviewButtonProps = TriggerProps & {
  item: LibraryItemSummary;
};

/**
 * Library files keep their signed URL in the detail payload; fetching it on open
 * avoids using the copy from the list, which may already be past its expiry.
 */
export function LibraryItemPreviewButton({
  item,
  ...trigger
}: LibraryItemPreviewButtonProps) {
  const [open, setOpen] = React.useState(false);
  const detail = useLibraryItem(open ? item.id : "");
  const data = detail.data;

  const fileUrl = data
    ? toFileUrl(data.url)
    : detail.isError
      ? toFileUrl(item.url)
      : null;

  return (
    <PDFPreviewDialog
      open={open}
      onOpenChange={setOpen}
      title={data?.title ?? item.title}
      description={`${data?.preview_kind_label ?? item.preview_kind_label} · ${data?.size_label ?? item.size_label} · private to you`}
      fileUrl={fileUrl}
      isPreparing={detail.isPending}
      trigger={<PreviewTrigger {...trigger} />}
    />
  );
}
