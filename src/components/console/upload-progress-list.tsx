"use client";

import { AlertCircle, Check, Loader2, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { formatFileSize } from "@/lib/uploads";
import type { UploadPhase, UploadProgressItem } from "@/lib/uploads/upload-types";
import { cn } from "@/lib/utils";

const ACTIVE: UploadPhase[] = ["queued", "presigning", "uploading", "completing"];

function statusLabel(item: UploadProgressItem): string {
  switch (item.phase) {
    case "queued":
      return "Waiting";
    case "presigning":
      return "Preparing";
    case "uploading":
      return `${item.percent}%`;
    case "completing":
      return "Finishing";
    case "done":
      return "Uploaded";
    case "cancelled":
      return "Cancelled";
    case "failed":
      return "Failed";
  }
}

type UploadProgressListProps = {
  items: UploadProgressItem[];
  /** Omit to hide the cancel control (e.g. after the form was submitted). */
  onCancel?: (id: string) => void;
  className?: string;
};

/**
 * Per-file upload rows: real byte progress, honest failures, a cancel control.
 *
 * Accessible by construction — a labelled region, a `progressbar` per file and
 * `role="alert"` on failures, so a screen reader hears the same thing the bar
 * shows.
 */
export function UploadProgressList({ items, onCancel, className }: UploadProgressListProps) {
  if (items.length === 0) return null;

  return (
    <div className={cn("space-y-2", className)}>
      <h3 className="text-sm font-medium">Uploads</h3>
      <ul aria-label="Upload progress" className="space-y-2">
        {items.map((item) => {
          const active = ACTIVE.includes(item.phase);
          const failed = item.phase === "failed";

          return (
            <li
              key={item.id}
              className="space-y-2 rounded-md border border-border bg-background p-3"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 space-y-0.5">
                  <p className="truncate text-sm font-medium">{item.filename}</p>
                  <p className="text-xs text-muted-foreground">
                    {formatFileSize(item.uploadedBytes)} of {formatFileSize(item.sizeBytes)}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  <span
                    className={cn(
                      "flex items-center gap-1 text-xs",
                      failed ? "text-destructive" : "text-muted-foreground",
                    )}
                  >
                    {item.phase === "done" ? (
                      <Check className="size-3.5" aria-hidden />
                    ) : active ? (
                      <Loader2 className="size-3.5 animate-spin motion-reduce:animate-none" aria-hidden />
                    ) : null}
                    {statusLabel(item)}
                  </span>
                  {onCancel && active ? (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      aria-label={`Cancel upload of ${item.filename}`}
                      onClick={() => onCancel(item.id)}
                    >
                      <X className="size-4" aria-hidden />
                    </Button>
                  ) : null}
                </div>
              </div>

              <div
                role="progressbar"
                aria-label={`${item.filename} upload progress`}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={item.percent}
                className="h-1.5 overflow-hidden rounded-full bg-muted"
              >
                <div
                  className={cn(
                    "h-full rounded-full transition-[width] duration-200 motion-reduce:transition-none",
                    failed ? "bg-destructive" : "bg-primary",
                  )}
                  style={{ width: `${item.percent}%` }}
                />
              </div>

              {failed && item.error ? (
                <p role="alert" className="flex items-start gap-1.5 text-xs text-destructive">
                  <AlertCircle className="mt-0.5 size-3.5 shrink-0" aria-hidden />
                  {item.error}
                </p>
              ) : null}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
