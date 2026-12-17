"use client";

import { FileText, Upload } from "lucide-react";
import * as React from "react";
import { toast } from "sonner";

import { PastPaperFormDialog } from "@/components/assessments/past-paper-form-dialog";
import { ConfirmDialog } from "@/components/console/confirm-dialog";
import { FilterBar } from "@/components/console/filter-bar";
import { FilterSearch } from "@/components/console/filter-controls";
import { PageHeader } from "@/components/console/page-header";
import { PaginationControls } from "@/components/console/pagination-controls";
import { EmptyBlock, ErrorBlock, LoadingBlock } from "@/components/console/query-state";
import { UploadProgressList } from "@/components/console/upload-progress-list";
import { PastPaperPreviewButton } from "@/components/pdf/pdf-file-preview";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useDirectUpload } from "@/hooks/use-direct-upload";
import { describeError, describeValidationError } from "@/lib/api/client";
import type { PastPaperSummary } from "@/lib/api/types";
import {
  usePastPaperAction,
  usePastPaperInvalidation,
  usePastPapers,
  useUploadPastPaperFile,
} from "@/lib/query/assessments";
import { useUploadConfig } from "@/lib/query/uploads";
import { DOCUMENT_UPLOAD_LABEL, MAX_DOCUMENT_BYTES, MAX_DOCUMENT_MB } from "@/lib/uploads";
import { DirectUploadUnavailableError } from "@/lib/uploads/upload-types";


export function TutorPastPapersView() {
  const [page, setPage] = React.useState(1);
  const [search, setSearch] = React.useState("");
  const [term, setTerm] = React.useState("");

  React.useEffect(() => {
    const timer = window.setTimeout(() => {
      setTerm(search.trim());
      setPage(1);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [search]);

  const papers = usePastPapers({ page, search: term || undefined });
  const publish = usePastPaperAction("publish");
  const remove = usePastPaperAction("delete");

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Tutor"
        title="Past papers"
        description={`Upload real examination papers — PDF, DOC or DOCX up to ${MAX_DOCUMENT_MB} MB — so students can rehearse under exam conditions.`}
        actions={<PastPaperFormDialog />}
      />

      <FilterBar>
        <FilterSearch
          id="paper-search"
          value={search}
          onChange={setSearch}
          placeholder="Search past papers"
          label="Search past papers"
        />
      </FilterBar>

      {papers.isPending ? <LoadingBlock rows={3} label="Loading past papers" /> : null}
      {papers.isError ? (
        <ErrorBlock message="We could not load past papers." onRetry={() => papers.refetch()} />
      ) : null}

      {papers.data && papers.data.results.length === 0 ? (
        <EmptyBlock
          icon={FileText}
          title="No past papers yet"
          description="Register a paper, upload its PDF, then publish it."
        />
      ) : null}

      {papers.data && papers.data.results.length > 0 ? (
        <>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {papers.data.results.map((paper) => (
              <Card key={paper.id} className="flex flex-col">
                <CardHeader className="gap-2">
                  <div className="flex items-start justify-between gap-2">
                    <CardTitle className="text-base">{paper.exam_title}</CardTitle>
                    <Badge variant={paper.status === "published" ? "default" : "outline"}>
                      {paper.status_label}
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {paper.year}
                    {paper.paper_label ? ` · ${paper.paper_label}` : ""} · {paper.subject.name}
                  </p>
                </CardHeader>
                <CardContent className="mt-auto space-y-3 text-sm">
                  <p className="text-xs text-muted-foreground">
                    {paper.files_count} document{paper.files_count === 1 ? "" : "s"} ·{" "}
                    {paper.download_count} download{paper.download_count === 1 ? "" : "s"}
                  </p>
                  <PastPaperDocumentUpload paper={paper} />
                  <div className="flex flex-wrap gap-2">
                    <PastPaperPreviewButton
                      paperId={paper.id}
                      title={paper.exam_title}
                      description={`${paper.year}${paper.paper_label ? ` · ${paper.paper_label}` : ""} · ${paper.subject.name}`}
                      hasFiles={paper.files_count > 0}
                      label="Read"
                    />
                    {paper.status !== "published" ? (
                      <ConfirmDialog
                        trigger={
                          <Button size="sm" disabled={paper.files_count === 0}>
                            <Upload className="size-4" aria-hidden />
                            Publish
                          </Button>
                        }
                        title="Publish this past paper?"
                        description="Published papers are visible to every student."
                        confirmLabel="Publish"
                        pending={publish.isPending}
                        onConfirm={() =>
                          publish.mutate(paper.id, {
                            onSuccess: () => toast.success("Past paper published."),
                            onError: (error) =>
                              toast.error(describeError(error, "Publishing failed.")),
                          })
                        }
                      />
                    ) : null}
                    <ConfirmDialog
                      trigger={
                        <Button variant="ghost" size="sm" className="text-destructive">
                          Delete
                        </Button>
                      }
                      title="Delete this past paper?"
                      description="The paper leaves the catalogue and students can no longer read it."
                      confirmLabel="Delete"
                      destructive
                      pending={remove.isPending}
                      onConfirm={() =>
                        remove.mutate(paper.id, {
                          onSuccess: () => toast.success("Past paper deleted."),
                          onError: (error) =>
                            toast.error(describeError(error, "Deleting failed.")),
                        })
                      }
                    />
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
          <PaginationControls
            page={papers.data.page}
            numPages={papers.data.num_pages}
            count={papers.data.count}
            onPageChange={setPage}
          />
        </>
      ) : null}
    </div>
  );
}

/**
 * Attaches a document to one paper.
 *
 * The browser PUTs the bytes straight into storage and the API creates the
 * `PastPaperFile` while completing the session, so a large scan never passes
 * through the web tier as a multipart body. Deployments without R2 credentials
 * fall back to the multipart endpoint.
 */
function PastPaperDocumentUpload({ paper }: { paper: PastPaperSummary }) {
  const uploadConfig = useUploadConfig();
  const fallback = useUploadPastPaperFile();
  const invalidate = usePastPaperInvalidation();

  const uploads = useDirectUpload({
    purpose: "past_paper",
    resourceId: paper.id,
    context: { is_primary: true },
  });

  const directEnabled = uploadConfig.data?.mode === "direct";
  const busy = fallback.isPending || uploads.isUploading;

  const uploadThroughApi = (file: File) => {
    fallback.mutate(
      { paperId: paper.id, file },
      {
        onSuccess: () => toast.success("Document uploaded."),
        onError: (error) => toast.error(describeValidationError(error, "The upload failed.")),
      },
    );
  };

  const onChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    // Clear first so picking the same file again re-triggers the change event.
    event.target.value = "";
    if (!file) return;

    if (file.size > MAX_DOCUMENT_BYTES) {
      const megabytes = file.size / (1024 * 1024);
      toast.error(
        `That document is ${megabytes.toFixed(1)} MB. The limit is ${MAX_DOCUMENT_MB} MB.`,
      );
      return;
    }

    if (!directEnabled) {
      uploadThroughApi(file);
      return;
    }

    try {
      await uploads.run([file]);
      invalidate();
      toast.success("Document uploaded.");
    } catch (error) {
      if (error instanceof DirectUploadUnavailableError) {
        // The stored upload mode flipped between read and write; fall back so
        // the document still reaches the paper.
        uploads.reset();
        uploadThroughApi(file);
        return;
      }
      toast.error(describeValidationError(error, "The upload failed."));
    }
  };

  return (
    <div className="space-y-1">
      <label
        htmlFor={`paper-file-${paper.id}`}
        className="text-xs uppercase tracking-wide text-muted-foreground"
      >
        Upload document
      </label>
      <p className="text-xs text-muted-foreground">{DOCUMENT_UPLOAD_LABEL}</p>
      <Input
        id={`paper-file-${paper.id}`}
        type="file"
        accept=".pdf,.doc,.docx"
        aria-describedby={`paper-file-hint-${paper.id}`}
        disabled={busy}
        onChange={onChange}
      />
      <UploadProgressList items={uploads.items} onCancel={uploads.cancel} />
      <p id={`paper-file-hint-${paper.id}`} className="sr-only">
        {DOCUMENT_UPLOAD_LABEL}
      </p>
    </div>
  );
}

