"use client";

import { ArrowLeft, Send, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import * as React from "react";
import { toast } from "sonner";

import { ConfirmDialog } from "@/components/console/confirm-dialog";
import { PageHeader } from "@/components/console/page-header";
import { ErrorBlock, LoadingBlock } from "@/components/console/query-state";
import { ResourcePreview } from "@/components/console/resource-preview";
import { ResourceStatusBadge } from "@/components/console/status-badge";
import { FormField } from "@/components/forms/form-field";
import { SelectField } from "@/components/forms/select-field";
import { SubmitButton } from "@/components/forms/submit-button";
import { PDFPreviewButton, isPdfFile } from "@/components/pdf/pdf-file-preview";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { describeError } from "@/lib/api/client";
import type { ResourceDetail } from "@/lib/api/types";
import { formatDateTime } from "@/lib/format";
import { useLevels } from "@/lib/query/academics";
import {
  useDeleteResource,
  useResource,
  useSubmitResource,
  useUpdateResource,
} from "@/lib/query/resources";
import { RESOURCE_TYPES } from "@/lib/validation/console";

/** Sentinel option for "no class level"; FormData cannot send `null`. */
const NO_LEVEL = "__none__";

export function ResourceDetailView({ resourceId }: { resourceId: string }) {
  const router = useRouter();
  const { data, isPending, isError, refetch } = useResource(resourceId);
  const submit = useSubmitResource();
  const remove = useDeleteResource();

  if (isPending) {
    return (
      <div className="space-y-4">
        <PageHeader eyebrow="Tutor" title="Resource" />
        <LoadingBlock rows={4} label="Loading resource" />
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className="space-y-4">
        <PageHeader eyebrow="Tutor" title="Resource" />
        <ErrorBlock message="This resource could not be loaded." onRetry={() => refetch()} />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <PageHeader
        eyebrow="Tutor"
        title={data.title}
        description={[
          data.subject.name,
          data.topic.title,
          data.level?.name,
        ]
          .filter(Boolean)
          .join(" · ")}
        actions={
          <>
            <Button asChild variant="outline">
              <Link href="/tutor/resources">
                <ArrowLeft className="size-4" aria-hidden />
                My resources
              </Link>
            </Button>
            <ResourcePreview
              resourceId={data.id}
              trigger={<Button variant="outline">Preview</Button>}
            />
            {data.status === "draft" || data.status === "rejected" ? (
              <Button
                disabled={submit.isPending}
                onClick={() =>
                  submit.mutate(data.id, {
                    onSuccess: () => toast.success("Submitted for review."),
                    onError: (error) =>
                      toast.error(
                        describeError(error, "The resource could not be submitted."),
                      ),
                  })
                }
              >
                <Send className="size-4" aria-hidden />
                Submit for review
              </Button>
            ) : null}
            <ConfirmDialog
              trigger={
                <Button variant="destructive" size="sm">
                  <Trash2 className="size-4" aria-hidden />
                  Delete
                </Button>
              }
              title={`Delete “${data.title}”?`}
              description="The files are removed with the record. Published resources disappear from student browsing immediately."
              confirmLabel="Delete resource"
              destructive
              pending={remove.isPending}
              onConfirm={() =>
                remove.mutate(data.id, {
                  onSuccess: () => {
                    toast.success("Resource removed.");
                    router.push("/tutor/resources");
                  },
                  onError: (error) =>
                    toast.error(describeError(error, "The resource could not be removed.")),
                })
              }
            />
          </>
        }
      />

      <div className="flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
        <ResourceStatusBadge status={data.status} />
        <span>Uploaded {formatDateTime(data.created_at)}</span>
        <span>{data.files_count} files</span>
        <span>{data.download_count} downloads</span>
      </div>

      {data.status === "rejected" && data.review_note ? (
        <Alert variant="destructive">
          <AlertTitle>Rejected by a moderator</AlertTitle>
          <AlertDescription>{data.review_note}</AlertDescription>
        </Alert>
      ) : null}

      {data.status === "pending" ? (
        <Alert>
          <AlertTitle>Waiting for review</AlertTitle>
          <AlertDescription>
            An administrator will publish or reject this resource. Editing it keeps it in the
            queue.
          </AlertDescription>
        </Alert>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle>Edit details</CardTitle>
          <CardDescription>
            Published resources return to review when you change them.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ResourceEditForm resource={data} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Files</CardTitle>
          <CardDescription>Stored privately and streamed through the app.</CardDescription>
        </CardHeader>
        <CardContent>
          {data.files.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              This resource only links to external content.
            </p>
          ) : (
            <ul className="divide-y divide-border">
              {data.files.map((file) => (
                <li key={file.id} className="flex flex-wrap items-center justify-between gap-3 py-2 text-sm">
                  <span className="flex min-w-0 items-center gap-2">
                    <span className="truncate">{file.original_name}</span>
                    <span className="shrink-0 text-xs text-muted-foreground">
                      {file.size_label}
                      {file.is_primary ? " · primary" : ""}
                    </span>
                  </span>
                  {isPdfFile(file.mime_type, file.original_name) ? (
                    <PDFPreviewButton
                      fileUrl={file.url}
                      title={file.original_name}
                      description={`${data.title} · ${file.size_label}`}
                    />
                  ) : (
                    <span className="text-xs text-muted-foreground">
                      No preview for this file type
                    </span>
                  )}
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function ResourceEditForm({ resource }: { resource: ResourceDetail }) {
  const update = useUpdateResource();
  const levels = useLevels();
  const [title, setTitle] = React.useState(resource.title);
  const [description, setDescription] = React.useState(resource.description);
  const [contentType, setContentType] = React.useState(resource.content_type);
  const [externalUrl, setExternalUrl] = React.useState(resource.external_url);
  const [level, setLevel] = React.useState(resource.level?.id ?? "");

  // `""` is the sentinel for "no class level": FormData cannot carry null, and
  // the API maps an empty string back to NULL.
  const levelOptions = [
    { value: NO_LEVEL, label: "No class level" },
    ...(levels.data ?? []).map((row) => ({ value: row.id, label: row.name })),
  ];

  const onSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const payload = new FormData();
    payload.set("title", title);
    payload.set("description", description);
    payload.set("content_type", contentType);
    payload.set("external_url", externalUrl);
    payload.set("level", level === NO_LEVEL ? "" : level);

    update.mutate(
      { id: resource.id, form: payload },
      {
        onSuccess: () => toast.success("Resource updated."),
        onError: (error) =>
          toast.error(describeError(error, "The changes could not be saved.")),
      },
    );
  };

  return (
    <form onSubmit={onSubmit} className="space-y-4" noValidate>
      <FormField
        id="detail-title"
        label="Title"
        value={title}
        onChange={(event) => setTitle(event.target.value)}
      />
      <div className="space-y-1">
        <label htmlFor="detail-description" className="text-sm font-medium">
          Description
        </label>
        <Textarea
          id="detail-description"
          rows={4}
          value={description}
          onChange={(event) => setDescription(event.target.value)}
        />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <SelectField
          id="detail-level"
          label="Class level"
          value={level || NO_LEVEL}
          options={levelOptions}
          description="Optional. Published resources return to review when this changes."
          onValueChange={setLevel}
        />
        <SelectField
          id="detail-content-type"
          label="Resource type"
          value={contentType}
          options={[...RESOURCE_TYPES]}
          onValueChange={(value) => setContentType(value as ResourceDetail["content_type"])}
        />
      </div>
      <FormField
        id="detail-external-url"
        label="External link"
        value={externalUrl}
        onChange={(event) => setExternalUrl(event.target.value)}
      />
      <SubmitButton pending={update.isPending}>Save changes</SubmitButton>
    </form>
  );
}


