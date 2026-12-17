"use client";

/**
 * PDF → Excalidraw import helpers.
 *
 * Everything here runs in the browser: the PDF is parsed by pdf.js, each page is
 * rasterised to a data URL, and the resulting pages are described as locked
 * Excalidraw image elements. The scene itself is written by the caller through
 * `api.addFiles()` + `api.updateScene()`, so the existing whiteboard autosave
 * (which externalises large files to the asset endpoint) keeps working untouched.
 */

import type { ExcalidrawImageElement } from "@excalidraw/excalidraw/element/types";
import type { BinaryFileData } from "@excalidraw/excalidraw/types";
import { GlobalWorkerOptions, getDocument } from "pdfjs-dist";
import type { PDFDocumentProxy, PDFPageProxy } from "pdfjs-dist";

// The worker must be configured before the first `getDocument()` call. This is
// the same asset react-pdf points at in `components/pdf/pdf-viewer.tsx`.
GlobalWorkerOptions.workerSrc = new URL(
  "pdfjs-dist/build/pdf.worker.min.mjs",
  import.meta.url,
).toString();

/** Hard cap for a file the browser is expected to parse without freezing. */
export const MAX_PDF_BYTES = 50 * 1024 * 1024;
/** Longest edge (in source pixels) a rendered page is allowed to have. */
const MAX_RENDER_EDGE = 2_000;
/** Longest edge (in canvas units) a page occupies when placed on the board. */
const DISPLAY_MAX_EDGE = 900;
/** Width of the generated page thumbnails used for page selection. */
const THUMBNAIL_MAX_EDGE = 150;
/** Space between placed pages, in canvas units. */
export const PAGE_GAP = 40;
/** Default number of columns for the grid layout. */
export const DEFAULT_GRID_COLUMNS = 2;
/** Quality used for the JPEG page images. Text stays legible at this level. */
const JPEG_QUALITY = 0.85;

export type PageLayout = "vertical" | "horizontal" | "grid";

/** A rasterised PDF page, ready to become an Excalidraw image element. */
export type ImportedPage = {
  pageNumber: number;
  dataURL: string;
  /** Source dimensions in rendered pixels. */
  width: number;
  height: number;
  mimeType: "image/jpeg";
};

/** A small preview used in the import dialog's page picker. */
export type PdfPageThumbnail = {
  pageNumber: number;
  dataURL: string;
  width: number;
  height: number;
};

/** Identifies the document a page came from, stored in `element.customData`. */
export type PdfImportDoc = {
  docId: string;
  fileName: string;
  pageCount: number;
};

export type PdfImportPageMeta = PdfImportDoc & { pageNumber: number };

/** The payload the dialog hands to the canvas after a successful render. */
export type PdfImportRequest = {
  pages: ImportedPage[];
  layout: PageLayout;
  columns: number;
  fileName: string;
};

export type PdfImportResult = {
  elements: ExcalidrawImageElement[];
  files: BinaryFileData[];
  doc: PdfImportDoc;
};

/** A failure raised by our own plumbing (for example the canvas is not ready). */
export class PdfImportError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "PdfImportError";
  }
}

type ProgressOptions = {
  /** Called after every finished page with the number done and total queued. */
  onProgress?: (done: number, total: number) => void;
  signal?: AbortSignal;
};

function assertNotAborted(signal?: AbortSignal) {
  if (signal?.aborted) {
    throw new DOMException("The import was cancelled.", "AbortError");
  }
}

/** Yields to the event loop so the progress UI can paint between pages. */
function nextFrame(): Promise<void> {
  return new Promise((resolve) => {
    if (typeof requestAnimationFrame === "function") {
      requestAnimationFrame(() => resolve());
    } else {
      setTimeout(resolve, 0);
    }
  });
}

function randomId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID().replace(/-/g, "");
  }
  return `${Math.random().toString(36).slice(2)}${Date.now().toString(36)}`;
}

/**
 * Returns a human-readable reason when `file` cannot be imported, or `null`
 * when it looks like a PDF this browser can attempt to parse.
 */
export function validatePdfFile(file: File): string | null {
  const looksLikePdf =
    file.type === "application/pdf" ||
    file.type === "application/x-pdf" ||
    /\.pdf$/i.test(file.name);
  if (!looksLikePdf) {
    return `${file.name} is not a PDF. Choose a .pdf file.`;
  }
  if (file.size === 0) {
    return `${file.name} is empty.`;
  }
  if (file.size > MAX_PDF_BYTES) {
    return `${file.name} is larger than 50 MB. Split it into smaller files first.`;
  }
  return null;
}

/** Turns pdf.js failures into copy a tutor can act on. */
export function describePdfError(error: unknown): string {
  if (error instanceof DOMException && error.name === "AbortError") {
    return "The import was cancelled.";
  }
  if (error instanceof Error) {
    if (error.name === "PdfImportError") return error.message;
    if (error.name === "PasswordException" || /password/i.test(error.message)) {
      return "This PDF is password-protected. Remove the password and try again.";
    }
    if (error.name === "InvalidPDFException") {
      return "This file is not a readable PDF. It may be corrupted.";
    }
    if (error.name === "MissingPDFException") {
      return "The PDF could not be read. Try downloading it again.";
    }
  }
  return "The PDF could not be read. Try a different file.";
}

type RenderOptions = { signal?: AbortSignal };

async function renderPage(
  page: PDFPageProxy,
  pageNumber: number,
  maxEdge: number,
  mimeType: "image/jpeg",
  quality: number,
): Promise<ImportedPage> {
  const base = page.getViewport({ scale: 1 });
  const scale = Math.min(maxEdge / Math.max(base.width, base.height), 2.5);
  const viewport = page.getViewport({ scale });

  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(viewport.width));
  canvas.height = Math.max(1, Math.round(viewport.height));

  const context = canvas.getContext("2d", { alpha: false });
  if (!context) {
    throw new Error("The browser could not create a canvas for this page.");
  }
  // Paint white so transparent PDF backgrounds do not turn black in JPEG.
  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, canvas.width, canvas.height);

  try {
    await page.render({ canvas, viewport, background: "#ffffff" }).promise;
    const dataURL = canvas.toDataURL(mimeType, quality);
    return {
      pageNumber,
      dataURL,
      width: viewport.width,
      height: viewport.height,
      mimeType,
    };
  } finally {
    // Release the backing store as soon as the pixels are captured.
    canvas.width = 0;
    canvas.height = 0;
  }
}

async function openDocument(
  file: File,
): Promise<{ doc: PDFDocumentProxy; destroy: () => Promise<void> }> {
  const data = new Uint8Array(await file.arrayBuffer());
  const loadingTask = getDocument({ data });
  const destroy = async () => {
    try {
      await loadingTask.destroy();
    } catch {
      // Destroying an already-failed document is harmless.
    }
  };
  try {
    return { doc: await loadingTask.promise, destroy };
  } catch (error) {
    // A failed load leaves the worker running; clean it up before rethrowing.
    void destroy();
    throw error;
  }
}

function clampPageNumbers(requested: number[], total: number): number[] {
  const unique = Array.from(new Set(requested)).filter(
    (page) => Number.isInteger(page) && page >= 1 && page <= total,
  );
  unique.sort((a, b) => a - b);
  return unique;
}

/**
 * Renders the requested pages (all pages by default) at import quality.
 *
 * Pages are rendered one at a time with a repaint between them so the dialog
 * stays responsive and a cancel request is honoured promptly.
 */
export async function renderPdfPages(
  file: File,
  options: RenderOptions & ProgressOptions & { pageNumbers?: number[] } = {},
): Promise<ImportedPage[]> {
  let destroy: (() => Promise<void>) | null = null;
  try {
    assertNotAborted(options.signal);
    const { doc, destroy: closeDocument } = await openDocument(file);
    destroy = closeDocument;
    const pageNumbers = options.pageNumbers?.length
      ? clampPageNumbers(options.pageNumbers, doc.numPages)
      : Array.from({ length: doc.numPages }, (_, index) => index + 1);

    if (pageNumbers.length === 0) {
      throw new Error("Select at least one page to import.");
    }

    const pages: ImportedPage[] = [];
    for (let index = 0; index < pageNumbers.length; index += 1) {
      assertNotAborted(options.signal);
      const page = await doc.getPage(pageNumbers[index]);
      try {
        pages.push(
          await renderPage(
            page,
            pageNumbers[index],
            MAX_RENDER_EDGE,
            "image/jpeg",
            JPEG_QUALITY,
          ),
        );
      } finally {
        page.cleanup();
      }
      options.onProgress?.(index + 1, pageNumbers.length);
      await nextFrame();
    }
    return pages;
  } finally {
    await destroy?.();
  }
}

/**
 * Loads the document and renders a small preview of every page so the tutor can
 * choose what to import. Thumbnails arrive incrementally through `onThumbnail`.
 */
export async function loadPdfThumbnails(
  file: File,
  options: RenderOptions & {
    onThumbnail?: (thumbnail: PdfPageThumbnail, done: number, total: number) => void;
  } = {},
): Promise<{ pageCount: number; thumbnails: PdfPageThumbnail[] }> {
  let destroy: (() => Promise<void>) | null = null;
  try {
    assertNotAborted(options.signal);
    const { doc, destroy: closeDocument } = await openDocument(file);
    destroy = closeDocument;
    const total = doc.numPages;
    const thumbnails: PdfPageThumbnail[] = [];

    for (let pageNumber = 1; pageNumber <= total; pageNumber += 1) {
      assertNotAborted(options.signal);
      const page = await doc.getPage(pageNumber);
      try {
        const base = page.getViewport({ scale: 1 });
        const scale = THUMBNAIL_MAX_EDGE / Math.max(base.width, base.height);
        const viewport = page.getViewport({ scale });
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(viewport.width));
        canvas.height = Math.max(1, Math.round(viewport.height));
        const context = canvas.getContext("2d", { alpha: false });
        if (!context) {
          throw new Error("The browser could not create a canvas for this page.");
        }
        context.fillStyle = "#ffffff";
        context.fillRect(0, 0, canvas.width, canvas.height);
        try {
          await page.render({ canvas, viewport, background: "#ffffff" }).promise;
          const thumbnail: PdfPageThumbnail = {
            pageNumber,
            dataURL: canvas.toDataURL("image/jpeg", 0.7),
            width: viewport.width,
            height: viewport.height,
          };
          thumbnails.push(thumbnail);
          options.onThumbnail?.(thumbnail, pageNumber, total);
        } finally {
          canvas.width = 0;
          canvas.height = 0;
        }
      } finally {
        page.cleanup();
      }
      await nextFrame();
    }

    return { pageCount: total, thumbnails };
  } finally {
    await destroy?.();
  }
}

/**
 * Positions pages on the canvas.
 *
 * Vertical and horizontal layouts stack pages edge to edge; grid packs them
 * into columns using the widest page per column and the tallest page per row.
 */
export function layoutPages(
  pages: readonly { width: number; height: number }[],
  layout: PageLayout,
  options: {
    columns?: number;
    gap?: number;
    originX?: number;
    originY?: number;
  } = {},
): { x: number; y: number }[] {
  const gap = options.gap ?? PAGE_GAP;
  const originX = options.originX ?? 0;
  const originY = options.originY ?? 0;
  const columns = Math.max(1, Math.floor(options.columns ?? DEFAULT_GRID_COLUMNS));

  if (layout === "vertical") {
    let y = originY;
    return pages.map((page) => {
      const position = { x: originX, y };
      y += page.height + gap;
      return position;
    });
  }

  if (layout === "horizontal") {
    let x = originX;
    return pages.map((page) => {
      const position = { x, y: originY };
      x += page.width + gap;
      return position;
    });
  }

  const columnWidths = new Array<number>(columns).fill(0);
  pages.forEach((page, index) => {
    const column = index % columns;
    columnWidths[column] = Math.max(columnWidths[column], page.width);
  });
  const columnX: number[] = [];
  let x = originX;
  for (let column = 0; column < columns; column += 1) {
    columnX[column] = x;
    x += columnWidths[column] + gap;
  }

  const rowCount = Math.ceil(pages.length / columns);
  const rowY: number[] = [];
  let y = originY;
  for (let row = 0; row < rowCount; row += 1) {
    rowY[row] = y;
    let rowHeight = 0;
    for (let column = 0; column < columns; column += 1) {
      const page = pages[row * columns + column];
      if (page) rowHeight = Math.max(rowHeight, page.height);
    }
    y += rowHeight + gap;
  }

  return pages.map((_, index) => ({
    x: columnX[index % columns],
    y: rowY[Math.floor(index / columns)],
  }));
}

type PositionedElement = {
  x: number;
  y: number;
  width: number;
  height: number;
  isDeleted?: boolean;
};

/** Bottom edge of the non-deleted elements, or `null` for an empty scene. */
export function getContentBottom(elements: readonly PositionedElement[]): number | null {
  let bottom: number | null = null;
  for (const element of elements) {
    if (element.isDeleted) continue;
    const candidate = element.y + element.height;
    bottom = bottom === null ? candidate : Math.max(bottom, candidate);
  }
  return bottom;
}

/** Left edge of the non-deleted elements, or `null` for an empty scene. */
export function getContentLeft(elements: readonly PositionedElement[]): number | null {
  let left: number | null = null;
  for (const element of elements) {
    if (element.isDeleted) continue;
    left = left === null ? element.x : Math.min(left, element.x);
  }
  return left;
}

function displaySize(page: ImportedPage): { width: number; height: number } {
  const scale = Math.min(1, DISPLAY_MAX_EDGE / Math.max(page.width, page.height));
  return { width: page.width * scale, height: page.height * scale };
}

/**
 * Builds locked image elements and the matching `BinaryFileData` entries.
 *
 * Pages are placed below existing content so an import never lands on top of
 * current work. Elements are locked so a stylus stroke annotates the page
 * instead of dragging it; erasing a stroke never touches the page itself.
 */
export function buildPdfImport(
  request: PdfImportRequest,
  existingElements: readonly PositionedElement[],
): PdfImportResult {
  if (request.pages.length === 0) {
    throw new Error("Select at least one page to import.");
  }

  const doc: PdfImportDoc = {
    docId: randomId(),
    fileName: request.fileName,
    pageCount: request.pages.length,
  };

  const sizes = request.pages.map(displaySize);
  const bottom = getContentBottom(existingElements);
  const left = getContentLeft(existingElements);
  const positions = layoutPages(sizes, request.layout, {
    columns: request.columns,
    originX: left ?? 0,
    originY: bottom === null ? 0 : bottom + PAGE_GAP * 2,
  });

  const now = Date.now();
  const elements: ExcalidrawImageElement[] = [];
  const files: BinaryFileData[] = [];

  request.pages.forEach((page, index) => {
    const fileId = randomId();
    const elementId = randomId();
    const { width, height } = sizes[index];
    const { x, y } = positions[index];
    const pageMeta: PdfImportPageMeta = { ...doc, pageNumber: page.pageNumber };

    files.push({
      id: fileId as BinaryFileData["id"],
      mimeType: page.mimeType,
      dataURL: page.dataURL as BinaryFileData["dataURL"],
      created: now,
    });

    elements.push({
      id: elementId,
      type: "image",
      x,
      y,
      width,
      height,
      angle: 0,
      strokeColor: "transparent",
      backgroundColor: "transparent",
      fillStyle: "solid",
      strokeWidth: 1,
      strokeStyle: "solid",
      roughness: 1,
      opacity: 100,
      roundness: null,
      seed: Math.floor(Math.random() * 2 ** 31),
      version: 1,
      versionNonce: Math.floor(Math.random() * 2 ** 31),
      index: null,
      isDeleted: false,
      groupIds: [],
      frameId: null,
      boundElements: null,
      updated: now,
      link: null,
      locked: true,
      fileId: fileId as ExcalidrawImageElement["fileId"],
      status: "saved",
      scale: [1, 1],
      crop: null,
      customData: { pdfImport: pageMeta },
    } as unknown as ExcalidrawImageElement);
  });

  return { elements, files, doc };
}

/** Reads the import metadata stored on an element, if it is an imported page. */
export function readPdfImportMeta(element: {
  customData?: Record<string, unknown>;
}): PdfImportPageMeta | null {
  const meta = element.customData?.pdfImport;
  if (!meta || typeof meta !== "object") return null;
  const candidate = meta as Partial<PdfImportPageMeta>;
  if (
    typeof candidate.docId !== "string" ||
    typeof candidate.fileName !== "string" ||
    typeof candidate.pageNumber !== "number" ||
    typeof candidate.pageCount !== "number"
  ) {
    return null;
  }
  return candidate as PdfImportPageMeta;
}

/** Groups imported page elements by document, in canvas order. */
export function groupImportedDocs(
  elements: readonly { isDeleted?: boolean; customData?: Record<string, unknown> }[],
): PdfImportDoc[] {
  const byId = new Map<string, PdfImportDoc>();
  const counts = new Map<string, number>();
  for (const element of elements) {
    if (element.isDeleted) continue;
    const meta = readPdfImportMeta(element);
    if (!meta) continue;
    counts.set(meta.docId, (counts.get(meta.docId) ?? 0) + 1);
    if (!byId.has(meta.docId)) {
      byId.set(meta.docId, {
        docId: meta.docId,
        fileName: meta.fileName,
        pageCount: meta.pageCount,
      });
    }
  }
  return Array.from(byId.values()).map((doc) => ({
    ...doc,
    pageCount: counts.get(doc.docId) ?? doc.pageCount,
  }));
}
