"use client";

import { Loader2 } from "lucide-react";
import type { PDFDocumentProxy } from "pdfjs-dist";
import * as React from "react";
import { Document, Page, pdfjs } from "react-pdf";

import { EmptyBlock, ErrorBlock } from "@/components/console/query-state";
import {
  PDFViewerToolbar,
  type PDFFitMode,
} from "@/components/pdf/pdf-viewer-toolbar";

/**
 * The worker must be configured in the module that renders `<Document>`:
 * react-pdf writes its default `workerSrc` at import time, so configuring it
 * anywhere else silently loses to module execution order.
 */
pdfjs.GlobalWorkerOptions.workerSrc = new URL(
  "pdfjs-dist/build/pdf.worker.min.mjs",
  import.meta.url,
).toString();

/** Module scope on purpose: a new object here would reload the document. */
const PDF_OPTIONS = { verbosity: 0 };

const MIN_SCALE = 0.35;
const MAX_SCALE = 3;
const ZOOM_STEP = 0.2;
/** Breathing room left around a fitted page, matching the container padding. */
const VIEWPORT_PADDING = 24;

const noop = () => {};

type FileState =
  | { status: "empty" }
  | { status: "loading" }
  | { status: "ready"; url: string }
  | { status: "error"; message: string };

type LoadResult = {
  requestKey: string;
  url: string | null;
  message: string | null;
};

function clampScale(value: number): number {
  if (!Number.isFinite(value)) return 1;
  return Math.min(MAX_SCALE, Math.max(MIN_SCALE, Math.round(value * 1000) / 1000));
}

function prefersReducedMotion(): boolean {
  return (
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

/** Surfaces the envelope message from the media route, with sane fallbacks. */
async function describeFailure(response: Response): Promise<string> {
  try {
    const payload = (await response.json()) as { message?: unknown };
    if (typeof payload.message === "string" && payload.message.trim()) {
      return payload.message;
    }
  } catch {
    // HTML error page or empty body: fall through to status-based copy.
  }

  if (response.status === 401) {
    return "Your session expired. Sign in again to preview this file.";
  }
  if (response.status === 403) {
    return "You do not have access to this file.";
  }
  if (response.status === 404) {
    return "This file is no longer available.";
  }
  return "The file service is unavailable. Please try again.";
}

/**
 * Loads the PDF bytes with the session cookies the media route expects and
 * hands pdf.js a blob URL. The URL is revoked as soon as the viewer closes or
 * a different file is requested, so no temporary URL outlives the preview.
 *
 * The fetch result is tagged with the request it belongs to instead of being
 * reset inside the effect, so a slow response can never overwrite a newer one.
 */
function usePdfObjectUrl(fileUrl: string | null) {
  const [attempt, setAttempt] = React.useState(0);
  const [result, setResult] = React.useState<LoadResult | null>(null);

  const requestKey = React.useMemo(() => `${fileUrl ?? ""}#${attempt}`, [fileUrl, attempt]);

  React.useEffect(() => {
    if (!fileUrl) return;

    const controller = new AbortController();
    let objectUrl: string | null = null;

    void (async () => {
      const settle = (url: string | null, message: string | null) => {
        if (!controller.signal.aborted) setResult({ requestKey, url, message });
      };

      try {
        const response = await fetch(fileUrl, {
          credentials: "same-origin",
          signal: controller.signal,
          headers: { Accept: "application/pdf" },
        });

        if (!response.ok) {
          settle(null, await describeFailure(response));
          return;
        }

        const contentType = (response.headers.get("content-type") ?? "").toLowerCase();
        // `application/octet-stream` is a legitimate fallback for stored files, so
        // only a type pdf.js cannot parse (HTML, JSON, an image) is a real mismatch.
        const looksLikePdf =
          contentType === "" ||
          contentType.includes("application/pdf") ||
          contentType.includes("application/octet-stream");
        if (!looksLikePdf) {
          settle(null, "That file is not a PDF, so it cannot be previewed here.");
          return;
        }

        const blob = await response.blob();
        if (blob.size === 0) {
          settle(null, "That file is empty.");
          return;
        }

        objectUrl = URL.createObjectURL(blob);
        if (controller.signal.aborted) {
          URL.revokeObjectURL(objectUrl);
          objectUrl = null;
          return;
        }
        settle(objectUrl, null);
      } catch {
        settle(
          null,
          "The document could not be loaded. Check your connection and try again.",
        );
      }
    })();

    return () => {
      controller.abort();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [fileUrl, requestKey]);

  const state: FileState = !fileUrl
    ? { status: "empty" }
    : result?.requestKey === requestKey
      ? result.url
        ? { status: "ready", url: result.url }
        : {
            status: "error",
            message:
              result.message ?? "The document could not be loaded. Please try again.",
          }
      : { status: "loading" };

  const retry = React.useCallback(() => setAttempt((value) => value + 1), []);

  return { state, retry };
}

function LoadingState({ label }: { label: string }) {
  return (
    <div
      role="status"
      className="flex h-full min-h-40 flex-col items-center justify-center gap-2 text-sm text-muted-foreground"
    >
      <Loader2 className="size-5 animate-spin motion-reduce:animate-none" aria-hidden />
      {label}
    </div>
  );
}

type PDFViewerProps = {
  fileUrl: string | null;
  title: string;
  description?: string;
  /** True while the caller is still resolving the file URL. */
  isPreparing?: boolean;
  /** Copy for the empty state when there is no previewable file. */
  unavailable?: { title: string; description: string };
  onClose: () => void;
};

/**
 * Full-screen, read-only PDF surface with custom paging, zoom and fit controls.
 *
 * The document view is keyed by the blob URL, so switching files remounts it and
 * every per-document value (page, zoom, error) starts clean without an effect.
 */
export function PDFViewer({
  fileUrl,
  title,
  description,
  isPreparing = false,
  unavailable,
  onClose,
}: PDFViewerProps) {
  const { state, retry } = usePdfObjectUrl(fileUrl);

  if (state.status === "ready") {
    return (
      <PDFDocumentView
        key={state.url}
        url={state.url}
        title={title}
        description={description}
        onRetryLoad={retry}
        onClose={onClose}
      />
    );
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <PDFViewerToolbar
        title={title}
        description={description}
        pageNumber={1}
        numPages={0}
        scale={1}
        fitMode="width"
        ready={false}
        canZoomIn={false}
        canZoomOut={false}
        onClose={onClose}
        onPreviousPage={noop}
        onNextPage={noop}
        onZoomIn={noop}
        onZoomOut={noop}
        onFitWidth={noop}
        onFitPage={noop}
      />

      <div className="relative flex-1 overflow-auto overscroll-contain bg-muted p-3 sm:p-4">
        {state.status === "loading" ? <LoadingState label="Loading document…" /> : null}

        {state.status === "empty" ? (
          <div className="flex h-full items-center justify-center">
            {isPreparing ? (
              <LoadingState label="Preparing preview…" />
            ) : (
              <EmptyBlock
                title={unavailable?.title ?? "No document to preview"}
                description={
                  unavailable?.description ??
                  "This item does not have a stored PDF file, so there is nothing to open here."
                }
              />
            )}
          </div>
        ) : null}

        {state.status === "error" ? (
          <div className="mx-auto max-w-md py-10">
            <ErrorBlock message={state.message} onRetry={retry} />
          </div>
        ) : null}
      </div>
    </div>
  );
}

type PDFDocumentViewProps = {
  url: string;
  title: string;
  description?: string;
  onRetryLoad: () => void;
  onClose: () => void;
};

function PDFDocumentView({
  url,
  title,
  description,
  onRetryLoad,
  onClose,
}: PDFDocumentViewProps) {
  const scrollRef = React.useRef<HTMLDivElement | null>(null);
  const pageRefs = React.useRef<(HTMLDivElement | null)[]>([]);

  const [numPages, setNumPages] = React.useState(0);
  const [pageNumber, setPageNumber] = React.useState(1);
  const [pageSize, setPageSize] = React.useState<{ width: number; height: number } | null>(
    null,
  );
  const [viewport, setViewport] = React.useState({ width: 0, height: 0 });
  const [fitMode, setFitMode] = React.useState<PDFFitMode>("width");
  const [manualScale, setManualScale] = React.useState(1);
  const [readError, setReadError] = React.useState<string | null>(null);

  const handleDocumentLoad = React.useCallback((document: PDFDocumentProxy) => {
    setNumPages(document.numPages);

    void document
      .getPage(1)
      .then((page) => {
        const { width, height } = page.getViewport({ scale: 1 });
        setPageSize({ width, height });
      })
      .catch(() => setPageSize(null));
  }, []);

  // The scroll box is the reference frame for both fitting and page tracking.
  React.useEffect(() => {
    const node = scrollRef.current;
    if (!node) return;

    const measure = () =>
      setViewport({ width: node.clientWidth, height: node.clientHeight });
    measure();

    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  // Scrolling through the stack keeps the page counter honest.
  React.useEffect(() => {
    const root = scrollRef.current;
    if (!root || numPages === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((entry) => entry.isIntersecting);
        if (visible.length === 0) return;

        const best = visible.reduce((current, entry) =>
          entry.intersectionRatio > current.intersectionRatio ? entry : current,
        );
        const next = Number((best.target as HTMLElement).dataset.pageNumber);
        if (Number.isFinite(next) && next > 0) setPageNumber(next);
      },
      { root, threshold: [0.2, 0.5, 0.8] },
    );

    pageRefs.current.slice(0, numPages).forEach((node) => {
      if (node) observer.observe(node);
    });
    return () => observer.disconnect();
  }, [numPages]);

  /**
   * A fit scale is a pure function of the viewport and the first page, so it is
   * derived on every render instead of being written back to state — resizing
   * the window keeps the page fitted without an extra effect.
   */
  const fitScale = React.useMemo(() => {
    if (!fitMode || !pageSize || viewport.width <= 0 || viewport.height <= 0) return null;

    const availableWidth = Math.max(viewport.width - VIEWPORT_PADDING * 2, 1);
    const availableHeight = Math.max(viewport.height - VIEWPORT_PADDING * 2, 1);
    const widthScale = availableWidth / pageSize.width;
    const heightScale = availableHeight / pageSize.height;

    return clampScale(fitMode === "page" ? Math.min(widthScale, heightScale) : widthScale);
  }, [fitMode, pageSize, viewport]);

  const scale = fitMode !== null && fitScale !== null ? fitScale : manualScale;

  const zoomBy = React.useCallback(
    (delta: number) => {
      setManualScale(clampScale(scale + delta));
      setFitMode(null);
    },
    [scale],
  );

  const fitWidth = React.useCallback(() => setFitMode("width"), []);
  const fitPage = React.useCallback(() => setFitMode("page"), []);

  const goToPage = React.useCallback(
    (target: number) => {
      if (numPages === 0) return;

      const bounded = Math.min(Math.max(target, 1), numPages);
      setPageNumber(bounded);
      pageRefs.current[bounded - 1]?.scrollIntoView({
        block: "start",
        behavior: prefersReducedMotion() ? "auto" : "smooth",
      });
    },
    [numPages],
  );

  // Page/zoom shortcuts live on the window: the dialog focus land on the
  // content element, so a handler on the wrapper would never see the event.
  React.useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey) return;

      const target = event.target as HTMLElement | null;
      if (target && ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName)) return;

      switch (event.key) {
        case "ArrowLeft":
        case "PageUp":
          event.preventDefault();
          goToPage(pageNumber - 1);
          break;
        case "ArrowRight":
        case "PageDown":
          event.preventDefault();
          goToPage(pageNumber + 1);
          break;
        case "+":
        case "=":
          event.preventDefault();
          zoomBy(ZOOM_STEP);
          break;
        case "-":
        case "_":
          event.preventDefault();
          zoomBy(-ZOOM_STEP);
          break;
        default:
          break;
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [goToPage, pageNumber, zoomBy]);

  const ready = numPages > 0 && readError === null;

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <PDFViewerToolbar
        title={title}
        description={description}
        pageNumber={pageNumber}
        numPages={numPages}
        scale={scale}
        fitMode={fitMode}
        ready={ready}
        canZoomIn={scale < MAX_SCALE}
        canZoomOut={scale > MIN_SCALE}
        onClose={onClose}
        onPreviousPage={() => goToPage(pageNumber - 1)}
        onNextPage={() => goToPage(pageNumber + 1)}
        onZoomIn={() => zoomBy(ZOOM_STEP)}
        onZoomOut={() => zoomBy(-ZOOM_STEP)}
        onFitWidth={fitWidth}
        onFitPage={fitPage}
      />

      <div
        ref={scrollRef}
        className="relative flex-1 overflow-auto overscroll-contain bg-muted p-3 sm:p-4"
      >
        {readError ? (
          <div className="mx-auto max-w-md py-10">
            <ErrorBlock message={readError} onRetry={onRetryLoad} />
          </div>
        ) : null}

        {!readError && numPages === 0 ? <LoadingState label="Rendering pages…" /> : null}

        <Document
          file={url}
          options={PDF_OPTIONS}
          loading={null}
          error={null}
          suspense={false}
          onLoadSuccess={handleDocumentLoad}
          onLoadError={() =>
            setReadError(
              "This document could not be read. It may be corrupted or password protected.",
            )
          }
        >
          <div className="mx-auto flex w-fit flex-col items-center gap-4">
            {Array.from({ length: numPages }, (_, index) => (
              <div
                key={index}
                data-page-number={index + 1}
                ref={(node) => {
                  pageRefs.current[index] = node;
                }}
                className="overflow-hidden bg-background shadow-sm ring-1 ring-foreground/10"
              >
                <Page
                  pageNumber={index + 1}
                  scale={scale}
                  loading={null}
                  error={null}
                  renderAnnotationLayer={false}
                  renderTextLayer={false}
                />
              </div>
            ))}
          </div>
        </Document>
      </div>
    </div>
  );
}
