"use client";

import { FileText } from "lucide-react";
import * as React from "react";

import { ErrorBlock, LoadingBlock } from "@/components/console/query-state";
import { PDFPreviewButton, isPdfFile } from "@/components/pdf/pdf-file-preview";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { resolveMediaUrl } from "@/lib/api/client";
import { formatDateTime } from "@/lib/format";
import { useResource } from "@/lib/query/resources";

type ResourcePreviewProps = {
  resourceId: string;
  trigger: React.ReactNode;
};

/** Read-only preview of a resource with inline PDF/video support. */
export function ResourcePreview({ resourceId, trigger }: ResourcePreviewProps) {
  const [open, setOpen] = React.useState(false);
  const { data, isPending, isError, refetch } = useResource(open ? resourceId : "");

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-h-[90vh] max-w-3xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{data?.title ?? "Resource preview"}</DialogTitle>
          <DialogDescription>
            {data
              ? `${data.subject.name} · ${data.topic.title} · uploaded by ${data.owner.full_name || data.owner.email}`
              : "Loading resource details…"}
          </DialogDescription>
        </DialogHeader>

        {isPending ? <LoadingBlock rows={3} label="Loading resource" /> : null}

        {isError ? (
          <ErrorBlock
            message="This resource could not be loaded."
            onRetry={() => refetch()}
          />
        ) : null}

        {data ? (
          <div className="space-y-4">
            {data.description ? (
              <p className="whitespace-pre-line text-sm text-muted-foreground">
                {data.description}
              </p>
            ) : (
              <p className="text-sm text-muted-foreground">No description provided.</p>
            )}

            {data.review_note ? (
              <p className="rounded-md border border-border bg-muted/40 p-3 text-sm">
                <span className="font-medium">Reviewer note:</span> {data.review_note}
              </p>
            ) : null}

            <dl className="grid gap-2 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-xs text-muted-foreground">Published</dt>
                <dd>{formatDateTime(data.published_at)}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Engagement</dt>
                <dd>
                  {data.download_count} downloads · {data.view_count} views
                </dd>
              </div>
            </dl>

            {data.files.length > 0 ? (
              <ul className="space-y-3">
                {data.files.map((file) => {
                  const url = resolveMediaUrl(file.url);
                  const isPdf = isPdfFile(file.mime_type, file.original_name);
                  const isVideo = file.mime_type.startsWith("video/");

                  return (
                    <li key={file.id} className="space-y-2 rounded-lg border border-border p-3">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                        <span className="flex min-w-0 items-center gap-2">
                          <FileText className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                          <span className="truncate">{file.original_name}</span>
                          <span className="text-xs text-muted-foreground">
                            {file.size_label}
                          </span>
                        </span>
                        {isPdf ? (
                          <PDFPreviewButton
                            fileUrl={url}
                            title={file.original_name}
                            description={`${data.title} · ${file.size_label}`}
                          />
                        ) : null}
                      </div>

                      {url && isVideo ? (
                        <video
                          src={url}
                          controls
                          className="w-full rounded-md border border-border"
                        />
                      ) : null}

                      {url && !isPdf && !isVideo ? (
                        <p className="text-xs text-muted-foreground">
                          This file type cannot be previewed here.
                        </p>
                      ) : null}
                    </li>
                  );
                })}
              </ul>
            ) : null}
          </div>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
