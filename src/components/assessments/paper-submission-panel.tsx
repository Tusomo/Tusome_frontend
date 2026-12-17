"use client";

import { ArrowDown, ArrowUp, Camera, FileUp, Send, Trash2 } from "lucide-react";
import * as React from "react";
import { toast } from "sonner";

import { SubmitButton } from "@/components/forms/submit-button";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { describeError } from "@/lib/api/client";
import type { StudentAttempt } from "@/lib/api/types";
import {
  useDeleteAttemptFile,
  useReorderAttemptFiles,
  useUploadAttemptFile,
} from "@/lib/query/assessments";

type PaperSubmissionPanelProps = {
  attempt: StudentAttempt;
  onSubmit: () => void;
  submitting: boolean;
};

/** Backend file-type tokens → the `accept` attribute the picker understands. */
const ACCEPT_BY_TYPE: Record<string, string> = {
  jpeg: "image/jpeg",
  png: "image/png",
  pdf: "application/pdf",
};

function acceptedMimeTypes(types: string[]): string {
  const configured = types.map((type) => ACCEPT_BY_TYPE[type]).filter(Boolean);
  return (configured.length > 0 ? configured : Object.values(ACCEPT_BY_TYPE)).join(",");
}

/**
 * Photograph-your-answers flow: upload pages, fix the order, then submit.
 * Pages are uploaded one at a time so a failed photo never loses the others.
 */
export function PaperSubmissionPanel({
  attempt,
  onSubmit,
  submitting,
}: PaperSubmissionPanelProps) {
  const upload = useUploadAttemptFile();
  const remove = useDeleteAttemptFile();
  const reorder = useReorderAttemptFiles();
  const inputRef = React.useRef<HTMLInputElement | null>(null);

  const pages = React.useMemo(
    () =>
      attempt.files
        .filter((file) => file.kind === "answer_page")
        .sort((a, b) => a.page_number - b.page_number),
    [attempt.files],
  );

  const remaining = Math.max(0, attempt.assessment.max_files - pages.length);

  async function handleFiles(fileList: FileList | null) {
    if (!fileList || fileList.length === 0) return;
    const chosen = Array.from(fileList).slice(0, remaining);
    if (chosen.length < fileList.length) {
      toast.warning(`Only ${remaining} more page(s) fit in this submission.`);
    }
    for (const file of chosen) {
      try {
        await upload.mutateAsync({ attemptId: attempt.id, file });
      } catch (error) {
        toast.error(describeError(error, `${file.name} could not be uploaded.`));
      }
    }
    if (chosen.length > 0) toast.success("Pages uploaded.");
    if (inputRef.current) inputRef.current.value = "";
  }

  function move(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= pages.length) return;
    const order = pages.map((page) => page.id);
    [order[index], order[target]] = [order[target], order[index]];
    reorder.mutate(
      { attemptId: attempt.id, files: order },
      {
        onError: (error) =>
          toast.error(describeError(error, "The page order could not be saved.")),
      },
    );
  }

  return (
    <Card>
      <CardHeader className="gap-1">
        <CardTitle className="flex items-center gap-2 text-base">
          <Camera className="size-4" aria-hidden />
          Your answer sheets
        </CardTitle>
        <p className="text-xs text-muted-foreground">
          {pages.length} of {attempt.assessment.max_files} page(s) uploaded · photos, screenshots or
          PDF up to {attempt.assessment.max_file_mb} MB each
          {attempt.assessment.paper_requires_cover_page
            ? " · photograph the cover page first"
            : ""}
        </p>
      </CardHeader>
      <CardContent className="space-y-3">
        {pages.length > 0 ? (
          <ol className="space-y-2">
            {pages.map((page, index) => (
              <li
                key={page.id}
                className="flex flex-wrap items-center gap-2 rounded-md border border-border p-2 text-sm"
              >
                <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-medium tabular-nums">
                  {page.page_number}
                </span>
                <span className="min-w-0 flex-1 truncate">{page.original_name}</span>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label={`Move page ${page.page_number} earlier`}
                  disabled={index === 0 || reorder.isPending}
                  onClick={() => move(index, -1)}
                >
                  <ArrowUp className="size-4" aria-hidden />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label={`Move page ${page.page_number} later`}
                  disabled={index === pages.length - 1 || reorder.isPending}
                  onClick={() => move(index, 1)}
                >
                  <ArrowDown className="size-4" aria-hidden />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label={`Remove page ${page.page_number}`}
                  disabled={remove.isPending}
                  onClick={() =>
                    remove.mutate(
                      { attemptId: attempt.id, fileId: page.id },
                      {
                        onSuccess: () => toast.success("Page removed."),
                        onError: (error) =>
                          toast.error(describeError(error, "The page could not be removed.")),
                      },
                    )
                  }
                >
                  <Trash2 className="size-4" aria-hidden />
                </Button>
              </li>
            ))}
          </ol>
        ) : (
          <p className="text-sm text-muted-foreground">
            No pages yet. Photograph or screenshot every sheet of your working, in order.
          </p>
        )}

        <div className="space-y-1">
          <Label htmlFor="paper-pages">
            {pages.length > 0 ? "Add more pages" : "Upload your pages"}
          </Label>
          <input
            ref={inputRef}
            id="paper-pages"
            type="file"
            multiple
            accept={acceptedMimeTypes(attempt.assessment.allowed_file_types)}
            disabled={remaining === 0 || upload.isPending}
            onChange={(event) => void handleFiles(event.target.files)}
            className="block w-full text-sm file:mr-3 file:rounded-md file:border file:border-input file:bg-background file:px-3 file:py-1.5 file:text-sm file:font-medium"
          />
          <p className="text-xs text-muted-foreground">
            {remaining === 0
              ? "This submission is full. Remove a page to replace it."
              : "Photos, screenshots of your work, or a PDF. Each page is numbered in the order you upload it."}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <SubmitButton
            type="button"
            pending={upload.isPending}
            disabled={remaining === 0}
            onClick={() => inputRef.current?.click()}
          >
            <FileUp className="size-4" aria-hidden />
            Choose photos or files
          </SubmitButton>
          <SubmitButton
            type="button"
            variant="outline"
            pending={submitting}
            disabled={pages.length === 0}
            onClick={onSubmit}
          >
            <Send className="size-4" aria-hidden />
            Submit answer sheets
          </SubmitButton>
        </div>
        {pages.length === 0 ? (
          <p className="text-xs text-muted-foreground">
            Upload at least one page before submitting.
          </p>
        ) : null}
      </CardContent>
    </Card>
  );
}
