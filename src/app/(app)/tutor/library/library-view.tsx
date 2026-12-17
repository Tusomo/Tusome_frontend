"use client";

import {
  Archive,
  ArchiveRestore,
  Eye,
  FileText,
  FileUp,
  FolderOpen,
  HardDrive,
  Image as ImageIcon,
  Music,
  Pencil,
  Trash2,
  Video,
  type LucideIcon,
} from "lucide-react";
import * as React from "react";
import { toast } from "sonner";

import { ConfirmDialog } from "@/components/console/confirm-dialog";
import { FileDropzone } from "@/components/console/file-dropzone";
import { FilterBar } from "@/components/console/filter-bar";
import { ClearFilters, FilterChips, FilterSearch } from "@/components/console/filter-controls";
import { PageHeader } from "@/components/console/page-header";
import { PaginationControls } from "@/components/console/pagination-controls";
import { EmptyBlock, ErrorBlock, LoadingBlock } from "@/components/console/query-state";
import { StatCard } from "@/components/console/stat-card";
import { UploadProgressList } from "@/components/console/upload-progress-list";
import { FormError } from "@/components/forms/form-error";
import { FormField } from "@/components/forms/form-field";
import { SubmitButton } from "@/components/forms/submit-button";
import { LibraryItemPreviewButton } from "@/components/pdf/pdf-file-preview";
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
import { Textarea } from "@/components/ui/textarea";
import { useDirectUpload } from "@/hooks/use-direct-upload";
import { describeError, resolveMediaUrl, toFieldErrors } from "@/lib/api/client";
import type { LibraryItemSummary, LibraryPreviewKind } from "@/lib/api/types";
import { formatDateTime } from "@/lib/format";
import {
  useCreateLibraryItem,
  useDeleteLibraryItem,
  useLibraryInvalidation,
  useLibraryItem,
  useLibraryItems,
  useLibraryStorage,
  useUpdateLibraryItem,
} from "@/lib/query/library";
import { useUploadConfig } from "@/lib/query/uploads";
import { DirectUploadUnavailableError } from "@/lib/uploads/upload-types";

const KIND_ICONS: Record<LibraryPreviewKind, LucideIcon> = {
  pdf: FileText,
  docx: FileText,
  text: FileText,
  image: ImageIcon,
  audio: Music,
  video: Video,
  none: FolderOpen,
};

const KIND_OPTIONS = [
  { value: "all", label: "All files" },
  { value: "pdf", label: "PDF" },
  { value: "docx", label: "Word" },
  { value: "text", label: "Text" },
  { value: "image", label: "Images" },
  { value: "audio", label: "Audio" },
  { value: "video", label: "Video" },
  { value: "none", label: "Other" },
] as const;

const STATE_OPTIONS = [
  { value: "active", label: "Active" },
  { value: "archived", label: "Archived" },
  { value: "all", label: "All" },
] as const;

type LibraryState = (typeof STATE_OPTIONS)[number]["value"];

export function TutorLibraryView() {
  const [search, setSearch] = React.useState("");
  const [kind, setKind] = React.useState("all");
  const [state, setState] = React.useState<LibraryState>("active");
  const [page, setPage] = React.useState(1);

  const items = useLibraryItems({
    search,
    kind: kind === "all" ? undefined : kind,
    archived: state === "active" ? false : state === "archived" ? true : undefined,
    page,
    page_size: 12,
    ordering: "-updated_at",
  });
  const storage = useLibraryStorage();

  const rows = items.data?.results ?? [];
  const hasFilters = search.trim() !== "" || kind !== "all" || state !== "active";

  return (
    <div className="space-y-4">
      <PageHeader
        eyebrow="Tutor"
        title="My library"
        description="Private files only you can see. Nothing here is published, moderated or shared."
        actions={<UploadLibraryItemDialog />}
      />

      {storage.data ? (
        <section aria-label="Library totals" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard label="Files" value={storage.data.items} icon={FolderOpen} />
          <StatCard label="Documents" value={storage.data.documents} icon={FileText} />
          <StatCard
            label="Media"
            value={storage.data.media}
            hint={`${storage.data.images} images`}
            icon={Video}
          />
          <StatCard
            label="Storage used"
            value={storage.data.size_label}
            hint={`${storage.data.archived} archived`}
            icon={HardDrive}
            tone="muted"
          />
        </section>
      ) : null}

      <FilterBar>
        <FilterChips
          label="Filter by state"
          value={state}
          options={STATE_OPTIONS}
          onChange={(value) => {
            setState(value as LibraryState);
            setPage(1);
          }}
        />
        <FilterChips
          label="Filter by file type"
          value={kind}
          options={KIND_OPTIONS}
          onChange={(value) => {
            setKind(value);
            setPage(1);
          }}
        />
        <FilterSearch
          id="library-search"
          placeholder="Title, description or file name"
          value={search}
          onChange={(value) => {
            setSearch(value);
            setPage(1);
          }}
          className="sm:ml-auto sm:w-64"
        />
        {hasFilters ? (
          <ClearFilters
            onClear={() => {
              setSearch("");
              setKind("all");
              setState("active");
              setPage(1);
            }}
          />
        ) : null}
      </FilterBar>

      {items.isPending ? <LoadingBlock rows={4} label="Loading your library" /> : null}

      {items.isError ? (
        <ErrorBlock
          message="Your library could not be loaded."
          onRetry={() => items.refetch()}
        />
      ) : null}

      {!items.isPending && !items.isError && rows.length === 0 ? (
        hasFilters ? (
          <EmptyBlock
            icon={FolderOpen}
            title="No files match"
            description="Try a different file type, or clear the filters to see everything in your library."
          />
        ) : (
          <EmptyBlock
            icon={FolderOpen}
            title="Your library is empty"
            description="Upload notes, slides or recordings you want to keep to yourself. Nothing here reaches students."
            action={<UploadLibraryItemDialog />}
          />
        )
      ) : null}

      {rows.length > 0 ? (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {rows.map((item) => (
            <li key={item.id}>
              <LibraryItemCard item={item} />
            </li>
          ))}
        </ul>
      ) : null}

      {items.data ? (
        <PaginationControls
          page={items.data.page}
          numPages={items.data.num_pages}
          count={items.data.count}
          disabled={items.isFetching}
          onPageChange={setPage}
        />
      ) : null}
    </div>
  );
}

/* -------------------------------------------------------------------- cards */

function LibraryItemCard({ item }: { item: LibraryItemSummary }) {
  const Icon = KIND_ICONS[item.preview_kind];
  const update = useUpdateLibraryItem();
  const remove = useDeleteLibraryItem();

  const toggleArchive = () => {
    const form = new FormData();
    form.set("is_archived", item.is_archived ? "false" : "true");

    update.mutate(
      { id: item.id, form },
      {
        onSuccess: () =>
          toast.success(item.is_archived ? "File restored." : "File archived."),
        onError: (error) =>
          toast.error(describeError(error, "The file could not be updated.")),
      },
    );
  };

  return (
    <article className="flex h-full flex-col gap-3 rounded-2xl bg-card p-5 ring-1 ring-foreground/10">
      <div className="flex items-start gap-3">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
          <Icon className="size-5" aria-hidden />
        </span>
        <div className="min-w-0 flex-1 space-y-1">
          <h3 className="truncate font-heading text-sm font-semibold leading-tight">
            {item.title}
          </h3>
          <p className="truncate text-xs text-muted-foreground">{item.original_name}</p>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-1">
          <Badge variant="outline">{item.preview_kind_label}</Badge>
          {item.is_archived ? <Badge variant="secondary">Archived</Badge> : null}
        </div>
      </div>

      <dl className="grid grid-cols-2 gap-2 text-xs text-muted-foreground">
        <div>
          <dt className="sr-only">File size</dt>
          <dd>{item.size_label}</dd>
        </div>
        <div className="text-right">
          <dt className="sr-only">Last updated</dt>
          <dd>Updated {formatDateTime(item.updated_at)}</dd>
        </div>
      </dl>

      <div className="mt-auto flex flex-wrap items-center gap-2">
        <LibraryPreviewDialog item={item} />

        <EditLibraryItemDialog item={item} />

        <Button variant="ghost" size="sm" disabled={update.isPending} onClick={toggleArchive}>
          {item.is_archived ? (
            <ArchiveRestore className="size-4" aria-hidden />
          ) : (
            <Archive className="size-4" aria-hidden />
          )}
          {item.is_archived ? "Restore" : "Archive"}
        </Button>

        <ConfirmDialog
          trigger={
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={`Delete ${item.title}`}
              disabled={remove.isPending}
            >
              <Trash2 className="size-4" aria-hidden />
            </Button>
          }
          title={`Delete “${item.title}”?`}
          description="The file is removed from your library and storage. This cannot be undone."
          confirmLabel="Delete file"
          destructive
          pending={remove.isPending}
          onConfirm={() =>
            remove.mutate(item.id, {
              onSuccess: () => toast.success("File removed."),
              onError: (error) =>
                toast.error(describeError(error, "The file could not be removed.")),
            })
          }
        />
      </div>
    </article>
  );
}

/* ------------------------------------------------------------------ preview */

/**
 * PDFs are rendered by react-pdf, so the browser's own PDF chrome (and the
 * download/print buttons it carries) never appears inside the console. Other
 * media types are shown in a details dialog; there is no download affordance.
 */
function LibraryPreviewDialog({ item }: { item: LibraryItemSummary }) {
  if (item.preview_kind === "pdf") return <LibraryItemPreviewButton item={item} />;

  return <LibraryDetailsDialog item={item} />;
}

function LibraryDetailsDialog({ item }: { item: LibraryItemSummary }) {
  const [open, setOpen] = React.useState(false);
  const detail = useLibraryItem(open ? item.id : "");
  const data = detail.data;
  const kind = data?.preview_kind ?? item.preview_kind;
  const url = resolveMediaUrl(data?.url ?? item.url);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          <Eye className="size-4" aria-hidden />
          Preview
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] max-w-3xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{data?.title ?? item.title}</DialogTitle>
          <DialogDescription>
            {data
              ? `${data.preview_kind_label} · ${data.size_label} · private to you`
              : "Loading file details…"}
          </DialogDescription>
        </DialogHeader>

        {detail.isPending ? <LoadingBlock rows={3} label="Loading file" /> : null}

        {detail.isError ? (
          <ErrorBlock
            message="This file could not be loaded."
            onRetry={() => detail.refetch()}
          />
        ) : null}

        {data ? (
          <div className="space-y-4">
            <p className="whitespace-pre-line text-sm text-muted-foreground">
              {data.description || "No note added."}
            </p>

            {url && kind === "image" ? (
              // eslint-disable-next-line @next/next/no-img-element -- uploads are streamed through the authenticated media route, so the optimiser cannot fetch them.
              <img
                src={url}
                alt={data.original_name}
                className="max-h-[55vh] w-full rounded-md border border-border object-contain"
              />
            ) : null}

            {url && kind === "video" ? (
              <video
                src={url}
                controls
                className="w-full rounded-md border border-border"
              />
            ) : null}

            {url && kind === "audio" ? <audio src={url} controls className="w-full" /> : null}

            {kind === "docx" || kind === "text" || kind === "none" ? (
              <p className="rounded-md border border-border bg-muted/40 p-3 text-sm text-muted-foreground">
                {data.preview_kind_label} files cannot be opened in the console. Keep PDFs,
                images, audio and video here for an in-app read.
              </p>
            ) : null}

            {url ? null : (
              <p className="text-sm text-destructive">This file is no longer stored.</p>
            )}
          </div>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

/* --------------------------------------------------------------------- edit */

function EditLibraryItemDialog({ item }: { item: LibraryItemSummary }) {
  const [open, setOpen] = React.useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="sm">
          <Pencil className="size-4" aria-hidden />
          Edit
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Edit “{item.title}”</DialogTitle>
          <DialogDescription>Rename the file or update the note you keep with it.</DialogDescription>
        </DialogHeader>
        {open ? <LibraryItemEditForm item={item} onSaved={() => setOpen(false)} /> : null}
      </DialogContent>
    </Dialog>
  );
}

function LibraryItemEditForm({
  item,
  onSaved,
}: {
  item: LibraryItemSummary;
  onSaved: () => void;
}) {
  const detail = useLibraryItem(item.id);
  const update = useUpdateLibraryItem();
  const [titleDraft, setTitleDraft] = React.useState<string | null>(null);
  const [descriptionDraft, setDescriptionDraft] = React.useState<string | null>(null);
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const [formError, setFormError] = React.useState<string | null>(null);

  const title = titleDraft ?? item.title;
  const description = descriptionDraft ?? detail.data?.description ?? "";

  const onSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (title.trim() === "") {
      setErrors({ title: "A title is required." });
      return;
    }

    const form = new FormData();
    form.set("title", title.trim());
    form.set("description", description);

    update.mutate(
      { id: item.id, form },
      {
        onSuccess: () => {
          toast.success("Library item updated.");
          onSaved();
        },
        onError: (error) => {
          const fields = toFieldErrors(error);
          setErrors(fields);
          setFormError(
            Object.keys(fields).length === 0
              ? describeError(error, "The file could not be updated.")
              : null,
          );
        },
      },
    );
  };

  if (detail.isPending) {
    return <LoadingBlock rows={3} label="Loading file details" />;
  }

  if (detail.isError) {
    return (
      <ErrorBlock
        message="This file could not be loaded."
        onRetry={() => detail.refetch()}
      />
    );
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4" noValidate>
      <FormField
        id="library-edit-title"
        label="Title"
        value={title}
        onChange={(event) => {
          setTitleDraft(event.target.value);
          if (errors.title) setErrors({ ...errors, title: "" });
        }}
        error={errors.title}
        disabled={update.isPending}
      />

      <div className="space-y-1">
        <label htmlFor="library-edit-description" className="text-sm font-medium">
          Note
        </label>
        <Textarea
          id="library-edit-description"
          rows={4}
          value={description}
          onChange={(event) => setDescriptionDraft(event.target.value)}
          disabled={update.isPending}
          aria-invalid={Boolean(errors.description)}
          aria-describedby={errors.description ? "library-edit-description-error" : undefined}
        />
        {errors.description ? (
          <p
            id="library-edit-description-error"
            role="alert"
            className="text-sm text-destructive"
          >
            {errors.description}
          </p>
        ) : null}
      </div>

      <FormError message={formError} />

      <SubmitButton pending={update.isPending}>Save changes</SubmitButton>
    </form>
  );
}

/* ------------------------------------------------------------------- upload */

function UploadLibraryItemDialog() {
  const [open, setOpen] = React.useState(false);
  const [uploading, setUploading] = React.useState(false);

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        // Closing mid-transfer would hide the progress while the item is still
        // being created server-side.
        if (!next && uploading) return;
        setOpen(next);
      }}
    >
      <DialogTrigger asChild>
        <Button>
          <FileUp className="size-4" aria-hidden />
          Add file
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Add a file to your library</DialogTitle>
          <DialogDescription>
            Stored privately: only you can open it. Students never see this folder.
          </DialogDescription>
        </DialogHeader>
        {open ? (
          <UploadLibraryItemForm
            onUploaded={() => setOpen(false)}
            onUploadingChange={setUploading}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

function UploadLibraryItemForm({
  onUploaded,
  onUploadingChange,
}: {
  onUploaded: () => void;
  onUploadingChange: (uploading: boolean) => void;
}) {
  const create = useCreateLibraryItem();
  const uploadConfig = useUploadConfig();
  const invalidateLibrary = useLibraryInvalidation();
  const [files, setFiles] = React.useState<File[]>([]);
  const [title, setTitle] = React.useState("");
  const [description, setDescription] = React.useState("");
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const [formError, setFormError] = React.useState<string | null>(null);

  // The API creates the library item while completing the upload, so the title
  // and note travel with the session instead of a multipart POST.
  const uploads = useDirectUpload({
    purpose: "library",
    context: { title: title.trim(), description },
  });

  const directEnabled = uploadConfig.data?.mode === "direct";
  const busy = create.isPending || uploads.isUploading;

  React.useEffect(() => {
    onUploadingChange(uploads.isUploading);
    return () => onUploadingChange(false);
  }, [uploads.isUploading, onUploadingChange]);

  /** The multipart endpoint, used when this deployment has no R2 credentials. */
  const createThroughApi = (file: File) => {
    const payload = new FormData();
    payload.set("file", file);
    payload.set("title", title.trim());
    payload.set("description", description);

    create.mutate(payload, {
      onSuccess: () => {
        toast.success("File added to your library.");
        onUploaded();
      },
      onError: (error) => {
        const fields = toFieldErrors(error);
        setErrors(fields);
        setFormError(
          Object.keys(fields).length === 0
            ? describeError(error, "The file could not be added.")
            : null,
        );
      },
    });
  };

  const onSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const file = files[0];
    if (!file) {
      setErrors({ file: "Choose a file to add to your library." });
      return;
    }

    setErrors({});
    setFormError(null);

    if (!directEnabled) {
      createThroughApi(file);
      return;
    }

    try {
      await uploads.run([file]);
      invalidateLibrary();
      toast.success("File added to your library.");
      onUploaded();
    } catch (error) {
      if (error instanceof DirectUploadUnavailableError) {
        // The stored upload mode flipped between read and write; fall back so
        // the file still lands in the library.
        uploads.reset();
        createThroughApi(file);
        return;
      }
      setFormError(describeError(error, "The file could not be added."));
    }
  };

  return (
    <form onSubmit={onSubmit} className="space-y-4" noValidate>
      <FileDropzone
        id="library-upload-file"
        files={files}
        onFilesChange={(next) => {
          setFiles(next);
          if (errors.file) setErrors({ ...errors, file: "" });
        }}
        multiple={false}
        disabled={busy}
        label="Drop a file here or browse"
      />
      {errors.file ? (
        <p role="alert" className="text-sm text-destructive">
          {errors.file}
        </p>
      ) : null}

      <UploadProgressList items={uploads.items} onCancel={uploads.cancel} />

      <FormField
        id="library-upload-title"
        label="Title (optional)"
        description="Leave blank to use the file name."
        value={title}
        onChange={(event) => setTitle(event.target.value)}
        error={errors.title}
        disabled={busy}
      />

      <div className="space-y-1">
        <label htmlFor="library-upload-description" className="text-sm font-medium">
          Note (optional)
        </label>
        <Textarea
          id="library-upload-description"
          rows={3}
          placeholder="What is this file for?"
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          disabled={busy}
          aria-invalid={Boolean(errors.description)}
          aria-describedby={
            errors.description ? "library-upload-description-error" : undefined
          }
        />
        {errors.description ? (
          <p
            id="library-upload-description-error"
            role="alert"
            className="text-sm text-destructive"
          >
            {errors.description}
          </p>
        ) : null}
      </div>

      <FormError message={formError} />

      <SubmitButton pending={busy}>Add to library</SubmitButton>
    </form>
  );
}

