"use client";

import { ArrowDownUp, ArrowLeftRight, FileText, LayoutGrid, Loader2, Upload } from "lucide-react";
import * as React from "react";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

import {
  DEFAULT_GRID_COLUMNS,
  describePdfError,
  loadPdfThumbnails,
  renderPdfPages,
  validatePdfFile,
  type PageLayout,
  type PdfImportRequest,
  type PdfPageThumbnail,
} from "./pdf-import";

type Phase = "idle" | "reading" | "ready" | "importing" | "error";

type Progress = { done: number; total: number };

const LAYOUT_OPTIONS: {
  value: PageLayout;
  label: string;
  hint: string;
  icon: typeof ArrowDownUp;
}[] = [
  { value: "vertical", label: "Stacked", hint: "One page after another", icon: ArrowDownUp },
  { value: "horizontal", label: "Side by side", hint: "Left to right", icon: ArrowLeftRight },
  { value: "grid", label: "Grid", hint: "Several pages per row", icon: LayoutGrid },
];

const COLUMN_OPTIONS = [2, 3, 4];

function ProgressBar({
  value,
  max,
  label,
}: {
  value: number;
  max: number;
  label: string;
}) {
  const percent = max > 0 ? Math.min(100, Math.round((value / max) * 100)) : 0;
  return (
    <div className="flex flex-col gap-1.5">
      <div
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={max}
        aria-valuenow={value}
        className="h-1.5 w-full overflow-hidden rounded-full bg-muted"
      >
        <div
          className="h-full rounded-full bg-primary transition-[width] duration-200 motion-reduce:transition-none"
          style={{ width: `${percent}%` }}
        />
      </div>
      <p className="text-xs text-muted-foreground" aria-live="polite">
        {label} · {value} of {max}
      </p>
    </div>
  );
}

export type PdfImportDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** A file dropped on the canvas; processed as soon as the dialog opens. */
  initialFile?: File | null;
  onImport: (request: PdfImportRequest) => Promise<void>;
};

export function PdfImportDialog({
  open,
  onOpenChange,
  initialFile,
  onImport,
}: PdfImportDialogProps) {
  const inputRef = React.useRef<HTMLInputElement>(null);
  const abortRef = React.useRef<AbortController | null>(null);

  const [file, setFile] = React.useState<File | null>(null);
  const [phase, setPhase] = React.useState<Phase>("idle");
  const [error, setError] = React.useState<string | null>(null);
  const [thumbnails, setThumbnails] = React.useState<PdfPageThumbnail[]>([]);
  const [selected, setSelected] = React.useState<number[]>([]);
  const [pageCount, setPageCount] = React.useState(0);
  const [readProgress, setReadProgress] = React.useState<Progress>({ done: 0, total: 0 });
  const [importProgress, setImportProgress] = React.useState<Progress>({ done: 0, total: 0 });
  const [layout, setLayout] = React.useState<PageLayout>("vertical");
  const [columns, setColumns] = React.useState(DEFAULT_GRID_COLUMNS);
  const [dragActive, setDragActive] = React.useState(false);

  const reset = React.useCallback(() => {
    abortRef.current?.abort();
    abortRef.current = null;
    setFile(null);
    setPhase("idle");
    setError(null);
    setThumbnails([]);
    setSelected([]);
    setPageCount(0);
    setReadProgress({ done: 0, total: 0 });
    setImportProgress({ done: 0, total: 0 });
    setLayout("vertical");
    setColumns(DEFAULT_GRID_COLUMNS);
    setDragActive(false);
  }, []);

  const startReading = React.useCallback(async (next: File) => {
    const problem = validatePdfFile(next);
    if (problem) {
      abortRef.current?.abort();
      abortRef.current = null;
      setFile(null);
      setPhase("error");
      setError(problem);
      setThumbnails([]);
      setSelected([]);
      setPageCount(0);
      setReadProgress({ done: 0, total: 0 });
      return;
    }

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setFile(next);
    setPhase("reading");
    setError(null);
    setThumbnails([]);
    setSelected([]);
    setPageCount(0);
    setReadProgress({ done: 0, total: 0 });

    try {
      const result = await loadPdfThumbnails(next, {
        signal: controller.signal,
        onThumbnail: (thumbnail, done, total) => {
          // A newer file may have replaced this one while the page was rendering.
          if (controller.signal.aborted) return;
          setThumbnails((previous) => [...previous, thumbnail]);
          setReadProgress({ done, total });
        },
      });
      if (controller.signal.aborted) return;
      setPageCount(result.pageCount);
      setThumbnails(result.thumbnails);
      setSelected(result.thumbnails.map((thumbnail) => thumbnail.pageNumber));
      setPhase("ready");
    } catch (cause) {
      if (controller.signal.aborted) return;
      setPhase("error");
      setError(describePdfError(cause));
    }
  }, []);

  const handleDialogOpenChange = React.useCallback(
    (next: boolean) => {
      if (!next) reset();
      onOpenChange(next);
    },
    [onOpenChange, reset],
  );

  React.useEffect(() => {
    if (!open || !initialFile) return;
    // Defer so pdf.js work starts after the dialog has painted, and so a quick
    // close can cancel it before it touches state.
    const handle = window.setTimeout(() => {
      void startReading(initialFile);
    }, 0);
    return () => window.clearTimeout(handle);
  }, [open, initialFile, startReading]);

  React.useEffect(() => () => abortRef.current?.abort(), []);

  const togglePage = React.useCallback((pageNumber: number) => {
    setSelected((previous) =>
      previous.includes(pageNumber)
        ? previous.filter((page) => page !== pageNumber)
        : [...previous, pageNumber].sort((a, b) => a - b),
    );
  }, []);

  const handleImport = React.useCallback(async () => {
    if (!file || selected.length === 0 || phase !== "ready") return;

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setPhase("importing");
    setError(null);
    setImportProgress({ done: 0, total: selected.length });

    try {
      const pages = await renderPdfPages(file, {
        pageNumbers: selected,
        signal: controller.signal,
        onProgress: (done, total) => setImportProgress({ done, total }),
      });
      if (controller.signal.aborted) return;
      await onImport({ pages, layout, columns, fileName: file.name });
      if (controller.signal.aborted) return;
      handleDialogOpenChange(false);
    } catch (cause) {
      if (controller.signal.aborted) return;
      setPhase("ready");
      setError(describePdfError(cause));
    }
  }, [columns, file, handleDialogOpenChange, layout, onImport, phase, selected]);

  const handleDrop = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    setDragActive(false);
    const next = event.dataTransfer.files?.[0];
    if (next) void startReading(next);
  };

  const allSelected = pageCount > 0 && selected.length === pageCount;
  const importLabel =
    selected.length > 0
      ? `Import ${selected.length} page${selected.length === 1 ? "" : "s"}`
      : "Import pages";

  return (
    <Dialog open={open} onOpenChange={handleDialogOpenChange}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Import a PDF</DialogTitle>
          <DialogDescription>
            Each page becomes a locked image, so you can write and draw on top without moving it.
            The file is processed in your browser and saved with the whiteboard.
          </DialogDescription>
        </DialogHeader>

        {error ? (
          <p
            role="alert"
            className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive"
          >
            {error}
          </p>
        ) : null}

        {!file ? (
          <div
            role="button"
            tabIndex={0}
            aria-label="Drop a PDF here or click to choose a file"
            onClick={() => inputRef.current?.click()}
            onKeyDown={(event) => {
              if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                inputRef.current?.click();
              }
            }}
            onDragOver={(event) => {
              event.preventDefault();
              event.dataTransfer.dropEffect = "copy";
              setDragActive(true);
            }}
            onDragLeave={() => setDragActive(false)}
            onDrop={handleDrop}
            className={cn(
              "flex cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border border-dashed px-4 py-10 text-center outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50",
              dragActive
                ? "border-primary bg-primary/5"
                : "border-border bg-muted/30 hover:bg-muted/50",
            )}
          >
            <Upload className="size-6 text-muted-foreground" aria-hidden />
            <p className="text-sm font-medium">Drop a PDF here, or click to choose</p>
            <p className="text-xs text-muted-foreground">Up to 50 MB. Nothing is uploaded to render the pages.</p>
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            <div className="flex items-center justify-between gap-2 rounded-lg border border-border bg-muted/30 px-3 py-2">
              <div className="flex min-w-0 items-center gap-2">
                <FileText className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{file.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {pageCount > 0 ? `${pageCount} page${pageCount === 1 ? "" : "s"}` : "Reading the document…"}
                  </p>
                </div>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="xs"
                disabled={phase === "importing"}
                onClick={() => {
                  reset();
                  inputRef.current?.click();
                }}
              >
                Change
              </Button>
            </div>

            {phase === "reading" ? (
              <ProgressBar
                value={readProgress.done}
                max={readProgress.total}
                label="Reading pages"
              />
            ) : null}
            {phase === "importing" ? (
              <ProgressBar
                value={importProgress.done}
                max={importProgress.total}
                label="Rendering pages"
              />
            ) : null}

            {phase === "ready" || phase === "importing" ? (
              <>
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-medium">Pages to import</p>
                  <div className="flex items-center gap-1">
                    <Button
                      type="button"
                      variant="ghost"
                      size="xs"
                      disabled={allSelected || phase === "importing"}
                      onClick={() => setSelected(thumbnails.map((thumbnail) => thumbnail.pageNumber))}
                    >
                      Select all
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="xs"
                      disabled={selected.length === 0 || phase === "importing"}
                      onClick={() => setSelected([])}
                    >
                      Clear
                    </Button>
                  </div>
                </div>

                <div className="max-h-56 overflow-y-auto rounded-lg border border-border p-2">
                  <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-5">
                    {thumbnails.map((thumbnail) => {
                      const checked = selected.includes(thumbnail.pageNumber);
                      return (
                        <label
                          key={thumbnail.pageNumber}
                          className={cn(
                            "flex cursor-pointer flex-col gap-1 rounded-md border p-1.5 transition-colors",
                            checked ? "border-primary bg-primary/5" : "border-border hover:bg-muted/50",
                          )}
                        >
                          <span className="flex h-20 items-center justify-center overflow-hidden rounded bg-muted">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={thumbnail.dataURL}
                              alt={`Preview of page ${thumbnail.pageNumber}`}
                              className="max-h-full w-auto max-w-full object-contain"
                            />
                          </span>
                          <span className="flex items-center gap-1.5 px-0.5">
                            <Checkbox
                              checked={checked}
                              disabled={phase === "importing"}
                              aria-label={`Include page ${thumbnail.pageNumber}`}
                              onCheckedChange={() => togglePage(thumbnail.pageNumber)}
                            />
                            <span className="text-xs font-medium">Page {thumbnail.pageNumber}</span>
                          </span>
                        </label>
                      );
                    })}
                  </div>
                </div>

                <div className="flex flex-col gap-2">
                  <p className="text-sm font-medium" id="pdf-layout-label">
                    Arrangement
                  </p>
                  <div className="flex flex-wrap gap-2" role="group" aria-labelledby="pdf-layout-label">
                    {LAYOUT_OPTIONS.map((option) => {
                      const Icon = option.icon;
                      return (
                        <Button
                          key={option.value}
                          type="button"
                          size="sm"
                          variant={layout === option.value ? "default" : "outline"}
                          aria-pressed={layout === option.value}
                          title={option.hint}
                          disabled={phase === "importing"}
                          onClick={() => setLayout(option.value)}
                        >
                          <Icon className="size-4" aria-hidden />
                          {option.label}
                        </Button>
                      );
                    })}
                  </div>
                  {layout === "grid" ? (
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-muted-foreground">Columns</span>
                      {COLUMN_OPTIONS.map((count) => (
                        <Button
                          key={count}
                          type="button"
                          size="xs"
                          variant={columns === count ? "secondary" : "outline"}
                          aria-pressed={columns === count}
                          disabled={phase === "importing"}
                          onClick={() => setColumns(count)}
                        >
                          {count}
                        </Button>
                      ))}
                    </div>
                  ) : null}
                  <p className="text-xs text-muted-foreground">
                    {selected.length} of {pageCount} page{pageCount === 1 ? "" : "s"} selected.
                    Pages land below your current work and stay locked.
                  </p>
                </div>
              </>
            ) : null}
          </div>
        )}

        <input
          ref={inputRef}
          type="file"
          accept="application/pdf,.pdf"
          className="sr-only"
          tabIndex={-1}
          onChange={(event) => {
            const next = event.target.files?.[0];
            event.target.value = "";
            if (next) void startReading(next);
          }}
        />

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => handleDialogOpenChange(false)}
          >
            Cancel
          </Button>
          <Button
            type="button"
            onClick={() => void handleImport()}
            disabled={phase !== "ready" || selected.length === 0}
          >
            {phase === "importing" ? (
              <Loader2 className="size-4 animate-spin motion-reduce:animate-none" aria-hidden />
            ) : (
              <Upload className="size-4" aria-hidden />
            )}
            {phase === "importing" ? "Rendering…" : importLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
