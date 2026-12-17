"use client";

import "@excalidraw/excalidraw/index.css";

import {
  CaptureUpdateAction,
  Excalidraw,
  exportToBlob,
  exportToSvg,
  getNonDeletedElements,
  getSceneVersion,
  serializeAsJSON,
} from "@excalidraw/excalidraw";
import type { ExcalidrawElement } from "@excalidraw/excalidraw/element/types";
import type {
  ExcalidrawImperativeAPI,
  ExcalidrawInitialDataState,
} from "@excalidraw/excalidraw/types";
import {
  AlertTriangle,
  Check,
  Clock3,
  Download,
  FileText,
  FileUp,
  Files,
  ImageDown,
  Loader2,
  Pencil,
  Save,
  Trash2,
  X,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import * as React from "react";
import { toast } from "sonner";

import { ConfirmDialog } from "@/components/console/confirm-dialog";
import { InlineSpinner } from "@/components/console/query-state";
import { WhiteboardDialog } from "@/components/console/whiteboard-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { describeError } from "@/lib/api/client";
import type { WhiteboardDetail, WhiteboardScene } from "@/lib/api/types";
import { formatDateTime } from "@/lib/format";
import {
  useDeleteWhiteboard,
  useSaveWhiteboardExport,
  useSaveWhiteboardScene,
  useUploadWhiteboardAsset,
} from "@/lib/query/whiteboards";

import {
  downloadBlob,
  exportFilename,
  externalizeSceneFiles,
  hydrateSceneFiles,
} from "./scene-files";
import { PdfImportDialog } from "./pdf-import-dialog";
import {
  buildPdfImport,
  groupImportedDocs,
  PdfImportError,
  readPdfImportMeta,
  type PdfImportDoc,
  type PdfImportRequest,
} from "./pdf-import";

/** How long the canvas stays quiet before the scene is written to the API. */
const AUTOSAVE_DELAY = 1_500;

type SaveState = "saved" | "dirty" | "saving" | "error";

type SceneElementLike = {
  isDeleted?: boolean;
  customData?: Record<string, unknown>;
};

/** Narrows the loosely typed stored scene so import metadata can be read. */
function isSceneElementLike(value: unknown): value is SceneElementLike {
  return typeof value === "object" && value !== null;
}

function readImportedDocs(elements: readonly unknown[]): PdfImportDoc[] {
  return groupImportedDocs(elements.filter(isSceneElementLike));
}

function sameDocs(a: readonly PdfImportDoc[], b: readonly PdfImportDoc[]): boolean {
  if (a.length !== b.length) return false;
  return a.every((doc, index) => {
    const other = b[index];
    return (
      other !== undefined &&
      doc.docId === other.docId &&
      doc.pageCount === other.pageCount &&
      doc.fileName === other.fileName
    );
  });
}

function prefersReducedMotion(): boolean {
  return (
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

/** Header facts refreshed from the API after every write. */
type BoardFacts = { version: number; elements: number };

const SAVE_LABELS: Record<SaveState, string> = {
  saved: "All changes saved",
  dirty: "Unsaved changes",
  saving: "Saving…",
  error: "The last save failed",
};

function toInitialData(scene: WhiteboardScene): ExcalidrawInitialDataState {
  // The API validates the document loosely because the canvas owns its element
  // shape; this cast is the single boundary between the two representations.
  return {
    elements: scene.elements ?? [],
    appState: scene.appState ?? {},
    files: scene.files ?? {},
  } as unknown as ExcalidrawInitialDataState;
}

function SaveStatusIcon({ status }: { status: SaveState }) {
  if (status === "saving") {
    return <Loader2 className="size-4 animate-spin motion-reduce:animate-none" aria-hidden />;
  }
  if (status === "error") {
    return <AlertTriangle className="size-4 text-destructive" aria-hidden />;
  }
  if (status === "dirty") return <Clock3 className="size-4" aria-hidden />;
  return <Check className="size-4" aria-hidden />;
}

/**
 * The editable canvas.
 *
 * The stored document is loaded once (after images hosted behind the media proxy
 * are turned back into data URLs) and from then on Excalidraw owns the scene.
 * Writes are debounced, coalesced and skipped when nothing changed, so a tutor
 * can draw without thinking about saving.
 */
export function WhiteboardStudio({ whiteboard }: { whiteboard: WhiteboardDetail }) {
  const router = useRouter();
  const { resolvedTheme } = useTheme();

  const saveScene = useSaveWhiteboardScene();
  const uploadAsset = useUploadWhiteboardAsset();
  const saveExport = useSaveWhiteboardExport();
  const removeWhiteboard = useDeleteWhiteboard();

  const apiRef = React.useRef<ExcalidrawImperativeAPI | null>(null);
  const timerRef = React.useRef<number | null>(null);
  const saveRef = React.useRef<(() => Promise<void>) | null>(null);
  const savedVersionRef = React.useRef<number | null>(null);
  const sequenceRef = React.useRef(0);
  const savingRef = React.useRef(false);
  const statusRef = React.useRef<SaveState>("saved");
  const initialSceneRef = React.useRef<WhiteboardScene>(whiteboard.scene_data ?? {});
  // fileId → storage key, so a save never re-uploads a picture already stored.
  const storedFilesRef = React.useRef(new Map<string, string>());

  const [initialData, setInitialData] = React.useState<ExcalidrawInitialDataState | null>(null);
  const [status, setStatus] = React.useState<SaveState>("saved");
  const [savedAt, setSavedAt] = React.useState(whiteboard.updated_at);
  const [facts, setFacts] = React.useState<BoardFacts>({
    version: whiteboard.version_number,
    elements: whiteboard.elements_count,
  });
  const [failure, setFailure] = React.useState<string | null>(null);
  const [importOpen, setImportOpen] = React.useState(false);
  const [pendingFile, setPendingFile] = React.useState<File | null>(null);
  const [importedDocs, setImportedDocs] = React.useState<PdfImportDoc[]>(() =>
    readImportedDocs(whiteboard.scene_data?.elements ?? []),
  );
  const sceneCountRef = React.useRef<number | null>(null);

  React.useEffect(() => {
    statusRef.current = status;
  }, [status]);

  // Hydrate the stored images once per board. Re-running on every cache update
  // would reset the canvas, so the effect is keyed on the id only.
  React.useEffect(() => {
    let cancelled = false;

    hydrateSceneFiles(initialSceneRef.current, storedFilesRef.current)
      .then((scene) => {
        if (!cancelled) setInitialData(toInitialData(scene));
      })
      .catch(() => {
        if (!cancelled) setInitialData(toInitialData(initialSceneRef.current));
      });

    return () => {
      cancelled = true;
    };
  }, [whiteboard.id]);

  const scheduleSave = React.useCallback(() => {
    if (timerRef.current) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => {
      timerRef.current = null;
      void saveRef.current?.();
    }, AUTOSAVE_DELAY);
  }, []);

  const saveNow = React.useCallback(async () => {
    if (timerRef.current) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }

    const api = apiRef.current;
    if (!api || savingRef.current) return;

    const elements = api.getSceneElements();
    const sceneVersion = getSceneVersion(elements);
    if (savedVersionRef.current !== null && sceneVersion === savedVersionRef.current) {
      setStatus("saved");
      return;
    }

    const scene = JSON.parse(
      serializeAsJSON(elements, api.getAppState(), api.getFiles(), "local"),
    ) as WhiteboardScene;

    savingRef.current = true;
    const sequence = sequenceRef.current;
    setStatus("saving");
    setFailure(null);

    try {
      // Oversized inline images move to storage first, otherwise a busy board
      // would eventually exceed the API's scene cap. The storage key is kept in
      // the scene (not the URL): the API signs a fresh URL on every read.
      const prepared = await externalizeSceneFiles(
        scene,
        async (file) => {
          const asset = await uploadAsset.mutateAsync({ id: whiteboard.id, file });
          return asset.path;
        },
        storedFilesRef.current,
      );

      const saved = await saveScene.mutateAsync({ id: whiteboard.id, scene: prepared });
      savedVersionRef.current = sceneVersion;
      setSavedAt(saved.updated_at);
      setFacts({ version: saved.version_number, elements: saved.elements_count });
      setStatus(sequenceRef.current === sequence ? "saved" : "dirty");
    } catch (error) {
      const message = describeError(error, "The whiteboard could not be saved.");
      setStatus("error");
      setFailure(message);
      toast.error(message);
    } finally {
      savingRef.current = false;
      // Edits made while the request was in flight still need writing.
      if (sequenceRef.current !== sequence) scheduleSave();
    }
  }, [scheduleSave, saveScene, uploadAsset, whiteboard.id]);

  React.useEffect(() => {
    saveRef.current = saveNow;
  }, [saveNow]);

  const handleSceneChange = React.useCallback(
    (elements: readonly ExcalidrawElement[]) => {
      // Only rescan when the element count changes: the metadata lives on the
      // elements themselves, and drawing updates an element in place.
      if (sceneCountRef.current !== elements.length) {
        sceneCountRef.current = elements.length;
        const nextDocs = readImportedDocs(elements);
        setImportedDocs((current) => (sameDocs(current, nextDocs) ? current : nextDocs));
      }

      const version = getSceneVersion(elements);

      // The first callback describes the restored scene, which is already saved.
      if (savedVersionRef.current === null) {
        savedVersionRef.current = version;
        return;
      }
      if (version === savedVersionRef.current) return;

      sequenceRef.current += 1;
      setStatus((current) => (current === "saving" ? current : "dirty"));
      scheduleSave();
    },
    [scheduleSave],
  );

  // A reload with pending edits must not discard them silently.
  React.useEffect(() => {
    const handler = (event: BeforeUnloadEvent) => {
      if (statusRef.current === "saved") return;
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, []);

  React.useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      if (!(event.metaKey || event.ctrlKey) || event.key.toLowerCase() !== "s") return;
      event.preventDefault();
      void saveRef.current?.();
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

  React.useEffect(() => {
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, []);

  const storeCopy = React.useCallback(
    async (blob: Blob, filename: string, format: "png" | "svg") => {
      await saveExport.mutateAsync({
        id: whiteboard.id,
        file: new File([blob], filename, { type: blob.type }),
        format,
      });
    },
    [saveExport, whiteboard.id],
  );

  const exportBoard = React.useCallback(
    async (format: "png" | "svg" | "json", alsoStore: boolean) => {
      const api = apiRef.current;
      if (!api) return;

      const filename = exportFilename(whiteboard.title, format === "json" ? "excalidraw" : format);

      try {
        if (format === "json") {
          const json = serializeAsJSON(
            api.getSceneElements(),
            api.getAppState(),
            api.getFiles(),
            "local",
          );
          downloadBlob(new Blob([json], { type: "application/json" }), filename);
        } else if (format === "png") {
          const blob = await exportToBlob({
            elements: getNonDeletedElements(api.getSceneElements()),
            appState: api.getAppState(),
            files: api.getFiles(),
            mimeType: "image/png",
            exportPadding: 16,
          });
          downloadBlob(blob, filename);
          if (alsoStore) await storeCopy(blob, filename, "png");
        } else {
          const svg = await exportToSvg({
            elements: getNonDeletedElements(api.getSceneElements()),
            appState: api.getAppState(),
            files: api.getFiles(),
            exportPadding: 16,
          });
          const markup = new XMLSerializer().serializeToString(svg);
          const blob = new Blob([markup], { type: "image/svg+xml" });
          downloadBlob(blob, filename);
          if (alsoStore) await storeCopy(blob, filename, "svg");
        }

        toast.success(
          alsoStore
            ? "Export downloaded and saved to this whiteboard."
            : "Your export has been downloaded.",
        );
      } catch (error) {
        toast.error(describeError(error, "The export could not be created."));
      }
    },
    [storeCopy, whiteboard.title],
  );

  /** Leaving the studio flushes anything the debounce has not written yet. */
  const leaveStudio = React.useCallback(async () => {
    if (statusRef.current !== "saved") await saveRef.current?.();
    router.push("/tutor/whiteboards");
  }, [router]);

  const deleteWhiteboard = React.useCallback(() => {
    if (timerRef.current) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    removeWhiteboard.mutate(whiteboard.id, {
      onSuccess: () => {
        toast.success("Whiteboard deleted.");
        router.push("/tutor/whiteboards");
      },
      onError: (error) => toast.error(describeError(error, "The whiteboard could not be deleted.")),
    });
  }, [removeWhiteboard, router, whiteboard.id]);

  const handlePdfImport = React.useCallback(async (request: PdfImportRequest) => {
    const api = apiRef.current;
    if (!api) {
      throw new PdfImportError("The canvas is still opening. Try again in a moment.");
    }

    const existing = api.getSceneElements();
    const result = buildPdfImport(request, existing);

    // Files must exist before the elements that reference them are rendered.
    api.addFiles(result.files);
    api.updateScene({
      // Pages go underneath existing work so annotations always stay visible.
      elements: [...result.elements, ...existing],
      captureUpdate: CaptureUpdateAction.IMMEDIATELY,
    });
    api.scrollToContent(result.elements, {
      fitToContent: true,
      animate: !prefersReducedMotion(),
    });

    setImportedDocs((current) =>
      current.some((doc) => doc.docId === result.doc.docId) ? current : [...current, result.doc],
    );
    toast.success(
      `Imported ${result.elements.length} page${result.elements.length === 1 ? "" : "s"} from ${request.fileName}.`,
    );
  }, []);

  const focusImportedDoc = React.useCallback((docId: string) => {
    const api = apiRef.current;
    if (!api) return;
    const pages = api
      .getSceneElements()
      .filter((element) => readPdfImportMeta(element)?.docId === docId);
    if (pages.length === 0) {
      toast.error("Those pages are no longer on the board.");
      return;
    }
    api.scrollToContent(pages, { fitToContent: true, animate: !prefersReducedMotion() });
  }, []);

  const removeImportedDoc = React.useCallback((doc: PdfImportDoc) => {
    const api = apiRef.current;
    if (!api) return;
    const elements = api.getSceneElements();
    const pageIds = new Set(
      elements
        .filter((element) => readPdfImportMeta(element)?.docId === doc.docId)
        .map((element) => element.id),
    );
    if (pageIds.size === 0) return;
    api.updateScene({
      elements: elements.filter((element) => !pageIds.has(element.id)),
      captureUpdate: CaptureUpdateAction.IMMEDIATELY,
    });
    setImportedDocs((current) => current.filter((item) => item.docId !== doc.docId));
    toast.success(
      `Removed ${pageIds.size} page${pageIds.size === 1 ? "" : "s"} from ${doc.fileName}.`,
    );
  }, []);

  const handleImportOpenChange = React.useCallback((open: boolean) => {
    setImportOpen(open);
    if (!open) setPendingFile(null);
  }, []);

  const handleCanvasDragOver = React.useCallback((event: React.DragEvent<HTMLDivElement>) => {
    const items = event.dataTransfer?.items;
    if (!items) return;
    const hasPdf = Array.from(items).some(
      (item) => item.kind === "file" && item.type === "application/pdf",
    );
    if (!hasPdf) return;
    // Claim the drag so the browser does not open the file and Excalidraw does
    // not try to treat the PDF as an image.
    event.preventDefault();
    event.stopPropagation();
    event.dataTransfer.dropEffect = "copy";
  }, []);

  const handleCanvasDrop = React.useCallback((event: React.DragEvent<HTMLDivElement>) => {
    const files = event.dataTransfer?.files;
    if (!files || files.length === 0) return;
    const pdf = Array.from(files).find(
      (file) => file.type === "application/pdf" || /\.pdf$/i.test(file.name),
    );
    if (!pdf) return;
    event.preventDefault();
    event.stopPropagation();
    setPendingFile(pdf);
    setImportOpen(true);
  }, []);

  return (
    <div className="flex h-full min-h-0 flex-col">
      <header className="flex shrink-0 items-center gap-2 border-b border-border bg-card px-2 py-2 sm:px-3">
        <Button
          variant="outline"
          size="sm"
          className="shrink-0"
          aria-label="Exit studio"
          onClick={() => void leaveStudio()}
        >
          <X className="size-4" aria-hidden />
          <span className="hidden sm:inline">Exit</span>
        </Button>

        <div className="flex min-w-0 flex-1 items-center gap-2">
          <h1
            className="min-w-0 truncate font-heading text-sm font-semibold tracking-tight sm:text-base"
            title={whiteboard.description || undefined}
          >
            {whiteboard.title}
          </h1>
          <Badge variant="outline" className="hidden shrink-0 sm:inline-flex">
            v{facts.version}
          </Badge>
          <Badge variant="outline" className="hidden shrink-0 md:inline-flex">
            {facts.elements} elements
          </Badge>
        </div>

        <div className="flex shrink-0 items-center gap-1 sm:gap-2">
          <WhiteboardDialog
            whiteboard={whiteboard}
            trigger={
              <Button variant="outline" size="sm" aria-label="Whiteboard details">
                <Pencil className="size-4" aria-hidden />
                <span className="hidden sm:inline">Details</span>
              </Button>
            }
          />
          <Button
            variant="outline"
            size="sm"
            aria-label="Import a PDF"
            disabled={!initialData}
            onClick={() => {
              setPendingFile(null);
              setImportOpen(true);
            }}
          >
            <FileUp className="size-4" aria-hidden />
            <span className="hidden md:inline">Import PDF</span>
          </Button>
          {importedDocs.length > 0 ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm" aria-label="Imported PDF pages">
                  <Files className="size-4" aria-hidden />
                  <span className="hidden md:inline">PDF pages</span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-72">
                <DropdownMenuLabel>Jump to a PDF</DropdownMenuLabel>
                {importedDocs.map((doc) => (
                  <DropdownMenuItem key={doc.docId} onSelect={() => focusImportedDoc(doc.docId)}>
                    <FileText className="size-4" aria-hidden />
                    <span className="min-w-0 flex-1 truncate" title={doc.fileName}>
                      {doc.fileName}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {doc.pageCount}p
                    </span>
                  </DropdownMenuItem>
                ))}
                <DropdownMenuSeparator />
                <DropdownMenuLabel>Remove imported pages</DropdownMenuLabel>
                {importedDocs.map((doc) => (
                  <DropdownMenuItem
                    key={`${doc.docId}-remove`}
                    variant="destructive"
                    onSelect={() => removeImportedDoc(doc)}
                  >
                    <Trash2 className="size-4" aria-hidden />
                    <span className="min-w-0 flex-1 truncate" title={doc.fileName}>
                      {doc.fileName}
                    </span>
                  </DropdownMenuItem>
                ))}
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onSelect={() => {
                    setPendingFile(null);
                    setImportOpen(true);
                  }}
                >
                  <FileUp className="size-4" aria-hidden />
                  Import another PDF
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : null}
          <Button
            variant="outline"
            size="sm"
            disabled={status === "saving"}
            aria-label="Save now"
            onClick={() => void saveNow()}
          >
            <Save className="size-4" aria-hidden />
            <span className="hidden sm:inline">Save now</span>
          </Button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button size="sm" aria-label="Export">
                <Download className="size-4" aria-hidden />
                <span className="hidden sm:inline">Export</span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-64">
              <DropdownMenuLabel>Download a copy</DropdownMenuLabel>
              <DropdownMenuItem onSelect={() => void exportBoard("png", false)}>
                <ImageDown className="size-4" aria-hidden />
                PNG image
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => void exportBoard("svg", false)}>
                <ImageDown className="size-4" aria-hidden />
                SVG vector
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => void exportBoard("json", false)}>
                <Download className="size-4" aria-hidden />
                Excalidraw JSON
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuLabel>Keep with this whiteboard</DropdownMenuLabel>
              <DropdownMenuItem
                disabled={saveExport.isPending}
                onSelect={() => void exportBoard("png", true)}
              >
                <ImageDown className="size-4" aria-hidden />
                Save PNG copy (thumbnail)
              </DropdownMenuItem>
              <DropdownMenuItem
                disabled={saveExport.isPending}
                onSelect={() => void exportBoard("svg", true)}
              >
                <ImageDown className="size-4" aria-hidden />
                Save SVG copy
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          <ConfirmDialog
            trigger={
              <Button variant="ghost" size="icon-sm" aria-label={`Delete ${whiteboard.title}`}>
                <Trash2 className="size-4" aria-hidden />
              </Button>
            }
            title="Delete this whiteboard?"
            description="The drawing, its stored versions and every saved image or export are removed. This cannot be undone."
            confirmLabel="Delete whiteboard"
            destructive
            pending={removeWhiteboard.isPending}
            onConfirm={deleteWhiteboard}
          />
        </div>
      </header>

      {failure ? (
        <p
          role="alert"
          className="shrink-0 border-b border-border bg-destructive/10 px-3 py-2 text-sm text-destructive"
        >
          {failure}
        </p>
      ) : null}

      <div
        className="relative min-h-0 flex-1 overflow-hidden bg-card"
        role="main"
        aria-label="Whiteboard canvas"
        onDragOverCapture={handleCanvasDragOver}
        onDropCapture={handleCanvasDrop}
      >
        {initialData ? (
          <Excalidraw
            initialData={initialData}
            theme={resolvedTheme === "dark" ? "dark" : "light"}
            excalidrawAPI={(api) => {
              apiRef.current = api;
            }}
            onChange={handleSceneChange}
          />
        ) : (
          <div className="flex h-full items-center justify-center">
            <InlineSpinner label="Opening your whiteboard" />
          </div>
        )}
      </div>

      <footer
        aria-live="polite"
        className="flex shrink-0 flex-wrap items-center gap-2 border-t border-border bg-card px-3 py-2 text-xs text-muted-foreground"
      >
        <SaveStatusIcon status={status} />
        <span className="font-medium text-foreground">{SAVE_LABELS[status]}</span>
        <span aria-hidden>·</span>
        <span>Last saved {formatDateTime(savedAt)}</span>
        <span className="ml-auto hidden sm:inline">Ctrl/⌘ + S saves immediately</span>
      </footer>

      <PdfImportDialog
        open={importOpen}
        onOpenChange={handleImportOpenChange}
        initialFile={pendingFile}
        onImport={handlePdfImport}
      />
    </div>
  );
}
