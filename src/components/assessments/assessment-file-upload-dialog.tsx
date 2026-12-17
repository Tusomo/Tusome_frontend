"use client";

import { Upload } from "lucide-react";
import * as React from "react";
import { toast } from "sonner";

import { FileDropzone } from "@/components/console/file-dropzone";
import { UploadProgressList } from "@/components/console/upload-progress-list";
import { SubmitButton } from "@/components/forms/submit-button";
import { FormField } from "@/components/forms/form-field";
import { SelectField } from "@/components/forms/select-field";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useDirectUpload } from "@/hooks/use-direct-upload";
import { describeValidationError } from "@/lib/api/client";
import { useUploadAssessmentFile } from "@/lib/query/assessments";
import { useUploadConfig } from "@/lib/query/uploads";
import { DirectUploadUnavailableError } from "@/lib/uploads/upload-types";

/** Uploads an assignment brief or supporting document for one assessment. */
export function AssessmentFileUploadDialog({ assessmentId }: { assessmentId: string }) {
  const [open, setOpen] = React.useState(false);
  const [title, setTitle] = React.useState("");
  const [description, setDescription] = React.useState("");
  const [kind, setKind] = React.useState<"brief" | "attachment">("brief");
  const [files, setFiles] = React.useState<File[]>([]);
  const upload = useUploadAssessmentFile();
  const uploadConfig = useUploadConfig();

  // The API creates the AssessmentFile while completing the upload, so the
  // metadata is sent with the session instead of a multipart POST.
  const uploads = useDirectUpload({
    purpose: "assessment_file",
    resourceId: assessmentId,
    // Mirrors the multipart endpoint: a blank title falls back to the filename.
    context: { title: title.trim() || files[0]?.name || "", description, kind },
  });

  const directEnabled = uploadConfig.data?.mode === "direct";
  const busy = upload.isPending || uploads.isUploading;

  function reset() {
    setTitle("");
    setDescription("");
    setKind("brief");
    setFiles([]);
    uploads.reset();
  }

  async function handleUpload() {
    const file = files[0];
    if (!file) {
      toast.error("Choose a file to upload.");
      return;
    }

    if (directEnabled) {
      try {
        await uploads.run([file]);
        toast.success("Document uploaded.");
        setOpen(false);
        reset();
      } catch (error) {
        if (error instanceof DirectUploadUnavailableError) {
          // Stale upload config: send the document through the API instead.
          upload.mutate(
            { assessmentId, title: title.trim() || file.name, description, kind, file },
            {
              onSuccess: () => {
                toast.success("Document uploaded.");
                setOpen(false);
                reset();
              },
              onError: (fallbackError) =>
                toast.error(describeValidationError(fallbackError, "The upload failed.")),
            },
          );
          return;
        }
        toast.error(describeValidationError(error, "The upload failed."));
      }
      return;
    }

    upload.mutate(
      { assessmentId, title: title.trim() || file.name, description, kind, file },
      {
        onSuccess: () => {
          toast.success("Document uploaded.");
          setOpen(false);
          reset();
        },
        onError: (error) =>
          toast.error(describeValidationError(error, "The upload failed.")),
      },
    );
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        // Closing mid-transfer would hide the progress while the document is
        // still being created server-side.
        if (!next && uploads.isUploading) return;
        setOpen(next);
        if (!next) reset();
      }}
    >
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          <Upload className="size-4" aria-hidden />
          Upload document
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Upload a document</DialogTitle>
          <DialogDescription>
            Briefs and rubrics are visible to every student who can see this assessment.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <FormField
            id="assessment-file-title"
            label="Title"
            placeholder="e.g. Assignment brief"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            disabled={busy}
          />
          <SelectField
            id="assessment-file-kind"
            label="Kind"
            value={kind}
            onValueChange={(value) => setKind(value as "brief" | "attachment")}
            options={[
              { value: "brief", label: "Assignment brief" },
              { value: "attachment", label: "Supporting document" },
            ]}
            disabled={busy}
          />
          <div className="space-y-2">
            <Label htmlFor="assessment-file-description">Description</Label>
            <Textarea
              id="assessment-file-description"
              rows={2}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              disabled={busy}
            />
          </div>
          <FileDropzone
            files={files}
            onFilesChange={setFiles}
            multiple={false}
            id="assessment-file-input"
            label="Drop the document here or browse"
            accept=".pdf,.doc,.docx,.png,.jpg"
            disabled={busy}
          />
          <UploadProgressList items={uploads.items} onCancel={uploads.cancel} />
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)} disabled={busy}>
            Cancel
          </Button>
          <SubmitButton type="button" pending={busy} onClick={handleUpload}>
            Upload
          </SubmitButton>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
