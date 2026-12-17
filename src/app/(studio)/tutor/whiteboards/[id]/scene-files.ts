/**
 * Helpers that move Excalidraw's embedded binary files between the canvas and
 * object storage.
 *
 * A scene keeps images either inline (``data:`` URLs) or, once they have been
 * uploaded, as a URL pointing at a stored asset. Inline payloads are what make a
 * scene grow past the API's size cap, so anything above
 * :data:`INLINE_FILE_LIMIT` is uploaded and replaced before the scene is saved.
 */
import { resolveMediaUrl } from "@/lib/api/client";
import type { WhiteboardScene, WhiteboardSceneFile } from "@/lib/api/types";

/** Inline characters kept in the scene JSON (~225 KB of binary data). */
export const INLINE_FILE_LIMIT = 300_000;

const MIME_EXTENSIONS: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
};

/** Reads a blob into a ``data:`` URL that Excalidraw can render directly. */
export function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error ?? new Error("The image could not be read."));
    reader.readAsDataURL(blob);
  });
}

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.rel = "noopener";
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  // Give the browser a tick to start the download before releasing the handle.
  window.setTimeout(() => URL.revokeObjectURL(url), 1_000);
}

/** Turns a board title into a safe download name. */
export function exportFilename(title: string, extension: string): string {
  const slug = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
  return `${slug || "whiteboard"}.${extension}`;
}

function asSceneFiles(scene: WhiteboardScene): Record<string, WhiteboardSceneFile> {
  return scene.files && typeof scene.files === "object" ? scene.files : {};
}

/**
 * A scene read back from the API carries resolved URLs (`/media/...` locally, a
 * signed R2 URL in production) or raw storage keys. Only keys belong in the
 * document: a saved URL would expire, and a resolved `/media/` path would gain a
 * second prefix the next time it is resolved. Anything unresolvable is kept.
 */
function toStorageKey(value: string): string {
  if (!value || value.startsWith("data:") || /^https?:\/\//i.test(value)) return value;
  return value.replace(/^\/+/, "").replace(/^media\//, "");
}

/**
 * Replaces stored file URLs with ``data:`` URLs so the canvas can render images
 * that live behind the authenticated media proxy. A file that cannot be fetched
 * keeps its stored URL: the element shows a missing image, and the reference is
 * never silently dropped from the scene the next time it is saved.
 *
 * ``stored`` remembers which storage key each canvas file came from, so a later
 * save writes that key back instead of uploading the same bytes again.
 */
export async function hydrateSceneFiles(
  scene: WhiteboardScene,
  stored?: Map<string, string>,
): Promise<WhiteboardScene> {
  const files = asSceneFiles(scene);
  const entries = Object.entries(files);
  if (entries.length === 0) return scene;

  const hydrated = await Promise.all(
    entries.map(async ([fileId, file]) => {
      const dataUrl = file.dataURL ?? "";
      if (!dataUrl || dataUrl.startsWith("data:")) return [fileId, file] as const;

      const key = toStorageKey(dataUrl);
      if (key) stored?.set(fileId, key);

      const url = resolveMediaUrl(dataUrl);
      if (!url) return [fileId, file] as const;

      try {
        const response = await fetch(url);
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const blob = await response.blob();
        return [
          fileId,
          { ...file, mimeType: file.mimeType || blob.type, dataURL: await blobToDataUrl(blob) },
        ] as const;
      } catch {
        return [fileId, file] as const;
      }
    }),
  );

  const next: Record<string, WhiteboardSceneFile> = {};
  for (const [fileId, file] of hydrated) next[fileId] = file;
  return { ...scene, files: next };
}

/**
 * Uploads every oversized inline file through ``upload`` and swaps it for the
 * storage key the API returned, keeping the saved scene well below the size cap.
 *
 * ``stored`` short-circuits files that already have a key on the server: the
 * canvas keeps the ``data:`` copy it renders, so without this cache every
 * autosave would upload the same picture again.
 */
export async function externalizeSceneFiles(
  scene: WhiteboardScene,
  upload: (file: File) => Promise<string>,
  stored?: Map<string, string>,
): Promise<WhiteboardScene> {
  const files = asSceneFiles(scene);
  const next: Record<string, WhiteboardSceneFile> = { ...files };
  let changed = false;

  for (const [fileId, file] of Object.entries(files)) {
    const dataUrl = file.dataURL ?? "";

    if (!dataUrl.startsWith("data:")) {
      const key = toStorageKey(dataUrl);
      if (key !== dataUrl) {
        next[fileId] = { ...file, dataURL: key };
        changed = true;
      }
      continue;
    }

    if (dataUrl.length <= INLINE_FILE_LIMIT) continue;

    const cached = stored?.get(fileId);
    if (cached) {
      next[fileId] = { ...file, dataURL: cached };
      changed = true;
      continue;
    }

    try {
      const blob = await (await fetch(dataUrl)).blob();
      const extension = MIME_EXTENSIONS[blob.type] ?? "png";
      const name = `whiteboard-${fileId.replace(/[^a-z0-9]/gi, "").slice(0, 12) || "image"}.${extension}`;
      const key = await upload(new File([blob], name, { type: blob.type || "image/png" }));
      if (!key) continue;
      stored?.set(fileId, key);
      next[fileId] = { ...file, mimeType: file.mimeType || blob.type, dataURL: key };
      changed = true;
    } catch {
      // Keep the inline copy: the scene still saves, and the tutor can retry.
    }
  }

  return changed ? { ...scene, files: next } : scene;
}
