"use client";

import { ExternalLink, FileText, Link2, Paperclip, Trash2 } from "lucide-react";
import * as React from "react";
import { toast } from "sonner";

import { ConfirmDialog } from "@/components/console/confirm-dialog";
import { FileDropzone } from "@/components/console/file-dropzone";
import { EmptyBlock, ErrorBlock, LoadingBlock } from "@/components/console/query-state";
import { UploadProgressList } from "@/components/console/upload-progress-list";
import { PDFPreviewButton, isPdfFile } from "@/components/pdf/pdf-file-preview";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useDirectUpload } from "@/hooks/use-direct-upload";
import { describeError } from "@/lib/api/client";
import type { ClassSummary } from "@/lib/api/types";
import { formatDate } from "@/lib/format";
import {
  useAddClassMaterial,
  useClassInvalidation,
  useClassMaterials,
  useDeleteClassMaterial,
} from "@/lib/query/classes";
import { useUploadConfig } from "@/lib/query/uploads";
import { DirectUploadUnavailableError } from "@/lib/uploads/upload-types";

/**
 * Handouts for one class. Enrolled students read stored PDFs in the built-in
 * viewer and open external links normally; the host and administrators can also
 * attach a file or a link and remove old ones.
 */
export function ClassMaterialsDialog({ classItem }: { classItem: ClassSummary }) {
  const [open, setOpen] = React.useState(false);
  const materials = useClassMaterials(classItem.id, open);
  const add = useAddClassMaterial();
  const remove = useDeleteClassMaterial();
  const uploadConfig = useUploadConfig();
  const invalidate = useClassInvalidation();

  const [title, setTitle] = React.useState("");
  const [description, setDescription] = React.useState("");
  const [link, setLink] = React.useState("");
  const [files, setFiles] = React.useState<File[]>([]);
  const [error, setError] = React.useState<string | null>(null);

  // The server attaches the handout while completing the upload, so the title
  // and note travel with the upload context instead of a second request.
  const uploads = useDirectUpload({
    purpose: "class_material",
    resourceId: classItem.id,
    context: { title: title.trim(), description },
  });

  const directEnabled = uploadConfig.data?.mode === "direct";
  const busy = add.isPending || uploads.isUploading;
  const canManage = Boolean(materials.data?.can_manage);

  function reset() {
    setTitle("");
    setDescription("");
    setLink("");
    setFiles([]);
    setError(null);
    uploads.reset();
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = title.trim();
    const file = files[0] ?? null;
    if (trimmed.length < 3) {
      setError("Give the material a descriptive title.");
      return;
    }
    if (!file && !link.trim()) {
      setError("Attach a file or paste a link.");
      return;
    }
    if (file && link.trim()) {
      setError("Share a file or a link, not both.");
      return;
    }
    setError(null);

    if (file && directEnabled) {
      try {
        await uploads.run([file]);
        invalidate();
        toast.success("Material shared with the class.");
        reset();
      } catch (uploadError) {
        if (uploadError instanceof DirectUploadUnavailableError) {
          // The stored upload mode flipped between read and write; fall back to
          // the multipart endpoint so the material is still shared.
          add.mutate(
            { id: classItem.id, title: trimmed, description, externalUrl: "", file },
            {
              onSuccess: () => {
                toast.success("Material shared with the class.");
                reset();
              },
              onError: (mutationError) =>
                setError(describeError(mutationError, "The material could not be shared.")),
            },
          );
          return;
        }
        setError(describeError(uploadError, "The material could not be shared."));
      }
      return;
    }

    add.mutate(
      { id: classItem.id, title: trimmed, description, externalUrl: link.trim(), file },
      {
        onSuccess: () => {
          toast.success("Material shared with the class.");
          reset();
        },
        onError: (mutationError) =>
          setError(describeError(mutationError, "The material could not be shared.")),
      },
    );
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        // Closing mid-transfer would hide the progress and strand a handout the
        // reader never saw appear.
        if (!next && uploads.isUploading) return;
        setOpen(next);
      }}
    >
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          <Paperclip className="size-4" aria-hidden />
          Materials
          {classItem.materials_count > 0 ? (
            <span className="text-muted-foreground">({classItem.materials_count})</span>
          ) : null}
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{classItem.title}</DialogTitle>
          <DialogDescription>
            Handouts shared with the students enrolled in this class.
          </DialogDescription>
        </DialogHeader>

        {materials.isPending ? <LoadingBlock rows={2} label="Loading materials" /> : null}
        {materials.isError ? (
          <ErrorBlock
            message="We could not load the class materials."
            onRetry={() => void materials.refetch()}
          />
        ) : null}

        {materials.data && materials.data.results.length === 0 ? (
          <EmptyBlock
            title="No materials yet"
            description={
              canManage
                ? "Attach the slides, worksheet or reading link so students can prepare."
                : "Your tutor has not shared any handouts for this class yet."
            }
          />
        ) : null}

        {materials.data && materials.data.results.length > 0 ? (
          <ul className="divide-y divide-border rounded-lg border border-border">
            {materials.data.results.map((material) => (
              <li key={material.id} className="flex flex-col gap-2 p-3 sm:flex-row sm:items-center">
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="truncate text-sm font-medium">{material.title}</span>
                    <Badge variant="outline">
                      {material.kind === "link" ? (
                        <Link2 className="size-3" aria-hidden />
                      ) : (
                        <FileText className="size-3" aria-hidden />
                      )}
                      {material.kind_label}
                    </Badge>
                    {material.size_bytes > 0 ? (
                      <span className="text-xs text-muted-foreground">{material.size_label}</span>
                    ) : null}
                  </div>
                  {material.description ? (
                    <p className="text-xs text-muted-foreground">{material.description}</p>
                  ) : null}
                  <p className="text-xs text-muted-foreground">
                    {material.created_by ?? "Staff"} · {formatDate(material.created_at)}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {material.kind === "link" ? (
                    material.url ? (
                      <Button asChild size="sm" variant="outline">
                        <a
                          href={material.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`Open ${material.title} in a new tab`}
                        >
                          <ExternalLink className="size-4" aria-hidden />
                          Open link
                        </a>
                      </Button>
                    ) : null
                  ) : isPdfFile(material.mime_type, material.original_name) ? (
                    <PDFPreviewButton
                      fileUrl={material.url}
                      title={material.title}
                      description={`${material.kind_label} · ${material.size_label}`}
                    />
                  ) : (
                    <span className="text-xs text-muted-foreground">
                      No preview for this file type
                    </span>
                  )}
                  {canManage ? (
                    <ConfirmDialog
                      trigger={
                        <Button size="sm" variant="ghost" aria-label={`Remove ${material.title}`}>
                          <Trash2 className="size-4" aria-hidden />
                        </Button>
                      }
                      title="Remove this material?"
                      description="Students lose access to this handout immediately. This cannot be undone."
                      confirmLabel="Remove material"
                      destructive
                      pending={remove.isPending}
                      onConfirm={() =>
                        remove.mutate(
                          { id: classItem.id, materialId: material.id },
                          {
                            onSuccess: () => toast.success("Material removed."),
                            onError: (mutationError) =>
                              toast.error(
                                describeError(
                                  mutationError,
                                  "The material could not be removed.",
                                ),
                              ),
                          },
                        )
                      }
                    />
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
        ) : null}

        {canManage ? (
          <form onSubmit={submit} className="space-y-3 rounded-lg border border-border p-3">
            <p className="text-sm font-medium">Share a new handout</p>
            <div className="space-y-1">
              <Label htmlFor="material-title">Title</Label>
              <Input
                id="material-title"
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                placeholder="Week 3 revision worksheet"
                maxLength={160}
                disabled={busy}
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="material-description">Description (optional)</Label>
              <Textarea
                id="material-description"
                rows={2}
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                maxLength={1000}
                disabled={busy}
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="material-link">Link (instead of a file)</Label>
              <Input
                id="material-link"
                type="url"
                value={link}
                onChange={(event) => setLink(event.target.value)}
                placeholder="https://…"
                disabled={busy}
              />
            </div>
            <FileDropzone
              id="material-file"
              files={files}
              onFilesChange={setFiles}
              multiple={false}
              disabled={busy}
              label="Drop one file here or browse"
            />
            <UploadProgressList items={uploads.items} onCancel={uploads.cancel} />
            {error ? (
              <p role="alert" className="text-sm text-destructive">
                {error}
              </p>
            ) : null}
            <div className="flex justify-end">
              <Button type="submit" size="sm" disabled={busy}>
                {busy ? "Sharing…" : "Share material"}
              </Button>
            </div>
          </form>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
