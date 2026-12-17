"use client";

import { Loader2 } from "lucide-react";
import dynamic from "next/dynamic";
import * as React from "react";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

/**
 * pdf.js touches `window`, `document` and `Worker`, so the viewer is loaded in
 * the browser only. react-pdf also has to be configured from the same module
 * that renders `<Document>`, which the dynamic import keeps intact.
 */
const PDFViewer = dynamic(
  () => import("@/components/pdf/pdf-viewer").then((module) => module.PDFViewer),
  {
    ssr: false,
    loading: () => (
      <div
        role="status"
        className="flex flex-1 flex-col items-center justify-center gap-2 bg-muted text-sm text-muted-foreground"
      >
        <Loader2 className="size-5 animate-spin motion-reduce:animate-none" aria-hidden />
        Opening viewer…
      </div>
    ),
  },
);

type PDFPreviewDialogProps = {
  title: string;
  description?: string;
  /** Same-origin `/api/media/…` path or a signed storage URL. */
  fileUrl: string | null;
  /** True while the caller is still resolving the file URL (e.g. a detail fetch). */
  isPreparing?: boolean;
  /** Copy for the empty state when the file exists but cannot be previewed. */
  unavailable?: { title: string; description: string };
  trigger?: React.ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
};

/**
 * Full-screen PDF preview.
 *
 * The dialog intentionally ships no download action and no native PDF chrome:
 * the viewer is rendered by react-pdf, so the toolbar is entirely ours. Saving
 * the bytes through the browser itself cannot be prevented and is not claimed.
 */
export function PDFPreviewDialog({
  title,
  description,
  fileUrl,
  isPreparing = false,
  unavailable,
  trigger,
  open: openProp,
  onOpenChange,
}: PDFPreviewDialogProps) {
  const [uncontrolledOpen, setUncontrolledOpen] = React.useState(false);
  const open = openProp ?? uncontrolledOpen;

  const handleOpenChange = React.useCallback(
    (next: boolean) => {
      if (openProp === undefined) setUncontrolledOpen(next);
      onOpenChange?.(next);
    },
    [onOpenChange, openProp],
  );

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      {trigger ? <DialogTrigger asChild>{trigger}</DialogTrigger> : null}
      <DialogContent
        showCloseButton={false}
        className="inset-0 top-0 left-0 flex h-dvh w-screen max-w-none translate-x-0 translate-y-0 flex-col gap-0 rounded-none p-0 sm:max-w-none"
      >
        <DialogTitle className="sr-only">{title}</DialogTitle>
        <DialogDescription className="sr-only">
          {description ?? "Read-only preview of the stored PDF document."}
        </DialogDescription>

        {open ? (
          <PDFViewer
            fileUrl={fileUrl}
            title={title}
            description={description}
            isPreparing={isPreparing}
            unavailable={unavailable}
            onClose={() => handleOpenChange(false)}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
