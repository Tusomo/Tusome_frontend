"use client";

import { ExternalLink, Eye } from "lucide-react";
import * as React from "react";

import { isPdfFile, PDFPreviewButton } from "@/components/pdf/pdf-file-preview";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { resolveMediaUrl } from "@/lib/api/client";

/** The minimum a stored assessment or question file needs to be openable. */
export type OpenableAttachment = {
  id: string;
  title?: string | null;
  original_name?: string | null;
  kind_label?: string | null;
  mime_type?: string | null;
  url?: string | null;
};

function isImageFile(mimeType?: string | null, name?: string | null): boolean {
  if (mimeType && /^image\//i.test(mimeType)) return true;
  if (mimeType && mimeType !== "application/octet-stream") return false;
  return Boolean(name && /\.(png|jpe?g|gif|webp)$/i.test(name));
}

/**
 * Opens any stored attachment the way its type allows: PDFs in the full-screen
 * reader, images in a dialog, everything else in a new tab. Renders nothing
 * when there is no URL, so callers can drop it in unconditionally.
 */
export function AttachmentOpenButton({
  file,
  label = "Open",
  noun = "attachment",
}: {
  file: OpenableAttachment;
  /** Visible trigger label. */
  label?: string;
  /** Noun used in the dialog's accessible description, e.g. "diagram". */
  noun?: string;
}) {
  const [open, setOpen] = React.useState(false);
  const url = resolveMediaUrl(file.url);
  if (!url) return null;

  const name = file.title || file.original_name || `Untitled ${noun}`;

  if (isPdfFile(file.mime_type, file.original_name)) {
    return (
      <PDFPreviewButton
        fileUrl={file.url}
        title={name}
        description={file.kind_label ?? undefined}
        label={label}
      />
    );
  }

  if (isImageFile(file.mime_type, file.original_name)) {
    return (
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger asChild>
          <Button type="button" variant="outline" size="sm">
            <Eye className="size-4" aria-hidden />
            {label}
          </Button>
        </DialogTrigger>
        <DialogContent className="max-h-[90vh] max-w-3xl overflow-y-auto">
          <DialogTitle className="sr-only">{name}</DialogTitle>
          <DialogDescription className="sr-only">
            {file.kind_label || `Image attached to this ${noun}.`}
          </DialogDescription>
          {/* Uploads stream through the authenticated media route, so the image
              optimiser cannot fetch them. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={url}
            alt={name}
            className="max-h-[75vh] w-full rounded-md object-contain"
          />
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Button asChild variant="outline" size="sm">
      <a href={url} target="_blank" rel="noopener noreferrer">
        <ExternalLink className="size-4" aria-hidden />
        {label}
      </a>
    </Button>
  );
}
