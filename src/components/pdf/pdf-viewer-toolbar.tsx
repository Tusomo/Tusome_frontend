"use client";

import {
  ChevronLeft,
  ChevronRight,
  Maximize,
  Minus,
  MoveHorizontal,
  Plus,
  X,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";

export type PDFFitMode = "width" | "page" | null;

type PDFViewerToolbarProps = {
  title: string;
  description?: string;
  pageNumber: number;
  numPages: number;
  scale: number;
  fitMode: PDFFitMode;
  ready: boolean;
  canZoomIn: boolean;
  canZoomOut: boolean;
  onClose: () => void;
  onPreviousPage: () => void;
  onNextPage: () => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onFitWidth: () => void;
  onFitPage: () => void;
};

/**
 * Chrome for the PDF viewer: closing, paging and zoom only.
 *
 * There is deliberately no download action here — the file bytes are already
 * reachable through the owning resource/library screen, and the preview must
 * stay read-only.
 */
export function PDFViewerToolbar({
  title,
  description,
  pageNumber,
  numPages,
  scale,
  fitMode,
  ready,
  canZoomIn,
  canZoomOut,
  onClose,
  onPreviousPage,
  onNextPage,
  onZoomIn,
  onZoomOut,
  onFitWidth,
  onFitPage,
}: PDFViewerToolbarProps) {
  return (
    <div className="flex flex-wrap items-center gap-1 border-b border-border bg-background px-2 py-2 sm:gap-2 sm:px-3">
      <div className="flex min-w-0 basis-full items-center gap-2 sm:basis-auto sm:flex-1">
        <Button variant="ghost" size="icon-sm" aria-label="Close preview" onClick={onClose}>
          <X aria-hidden />
        </Button>
        <div className="min-w-0">
          <p className="truncate text-sm font-medium">{title}</p>
          {description ? (
            <p className="truncate text-xs text-muted-foreground">{description}</p>
          ) : null}
        </div>
      </div>

      <div role="group" aria-label="Page navigation" className="flex items-center gap-1">
        <Button
          variant="outline"
          size="icon-sm"
          aria-label="Previous page"
          onClick={onPreviousPage}
          disabled={!ready || pageNumber <= 1}
        >
          <ChevronLeft aria-hidden />
        </Button>
        <span
          className="min-w-20 text-center text-xs tabular-nums text-muted-foreground"
          aria-live="polite"
        >
          {ready ? `${pageNumber} / ${numPages}` : "– / –"}
        </span>
        <Button
          variant="outline"
          size="icon-sm"
          aria-label="Next page"
          onClick={onNextPage}
          disabled={!ready || pageNumber >= numPages}
        >
          <ChevronRight aria-hidden />
        </Button>
      </div>

      <Separator
        orientation="vertical"
        className="mx-1 hidden data-vertical:h-5 data-vertical:self-center sm:block"
      />

      <div role="group" aria-label="Zoom" className="flex items-center gap-1">
        <Button
          variant="outline"
          size="icon-sm"
          aria-label="Zoom out"
          onClick={onZoomOut}
          disabled={!ready || !canZoomOut}
        >
          <Minus aria-hidden />
        </Button>
        <span className="w-12 text-center text-xs tabular-nums text-muted-foreground">
          {Math.round(scale * 100)}%
        </span>
        <Button
          variant="outline"
          size="icon-sm"
          aria-label="Zoom in"
          onClick={onZoomIn}
          disabled={!ready || !canZoomIn}
        >
          <Plus aria-hidden />
        </Button>
        <Button
          variant={fitMode === "width" ? "secondary" : "outline"}
          size="sm"
          aria-label="Fit width"
          aria-pressed={fitMode === "width"}
          onClick={onFitWidth}
          disabled={!ready}
        >
          <MoveHorizontal aria-hidden />
          <span className="hidden sm:inline">Fit width</span>
        </Button>
        <Button
          variant={fitMode === "page" ? "secondary" : "outline"}
          size="sm"
          aria-label="Fit page"
          aria-pressed={fitMode === "page"}
          onClick={onFitPage}
          disabled={!ready}
        >
          <Maximize aria-hidden />
          <span className="hidden sm:inline">Fit page</span>
        </Button>
      </div>
    </div>
  );
}
