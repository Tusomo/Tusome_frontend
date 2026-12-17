"use client";

import { useQueryClient } from "@tanstack/react-query";
import { ListTree, Paperclip, Trash2 } from "lucide-react";
import * as React from "react";
import { toast } from "sonner";

import { ConfirmDialog } from "@/components/console/confirm-dialog";
import { FileDropzone } from "@/components/console/file-dropzone";
import { ErrorBlock, LoadingBlock } from "@/components/console/query-state";
import { UploadProgressList } from "@/components/console/upload-progress-list";
import { FormField } from "@/components/forms/form-field";
import { SelectField } from "@/components/forms/select-field";
import { SubmitButton } from "@/components/forms/submit-button";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { useDirectUpload } from "@/hooks/use-direct-upload";
import { describeError } from "@/lib/api/client";
import type {
  AnswerKind,
  MarkingCriterion,
  QuestionPart,
  QuestionStimulusFile,
} from "@/lib/api/types";
import {
  useAddQuestionFile,
  useCreateMarkingCriterion,
  useCreateQuestionPart,
  useDeleteMarkingCriterion,
  useDeleteQuestionFile,
  useDeleteQuestionPart,
  useQuestion,
} from "@/lib/query/assessments";
import { queryKeys } from "@/lib/query/keys";
import { useUploadConfig } from "@/lib/query/uploads";
import { formatFileSize } from "@/lib/uploads";
import { DirectUploadUnavailableError } from "@/lib/uploads/upload-types";

const ANSWER_KIND_OPTIONS = [
  { value: "text", label: "Written response" },
  { value: "short", label: "Short answer" },
  { value: "numeric", label: "Numeric" },
  { value: "essay", label: "Extended writing" },
  { value: "drawing", label: "Drawing or diagram" },
] as const;

const FILE_KIND_OPTIONS = [
  { value: "stimulus", label: "Stimulus (source material)" },
  { value: "diagram", label: "Diagram or image" },
] as const;

/**
 * Scenario authoring: the sub-questions and the rubric live here, not in the
 * question form, because one question can carry a dozen parts and criteria.
 */
export function QuestionStructureDialog({
  questionId,
  questionText,
}: {
  questionId: string;
  questionText?: string;
}) {
  const [open, setOpen] = React.useState(false);
  const { data, isPending, isError, refetch } = useQuestion(open ? questionId : "");

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button
          variant="ghost"
          size="sm"
          aria-label={`Edit parts and rubric${questionText ? `: ${questionText}` : ""}`}
        >
          <ListTree className="size-4" aria-hidden />
          Structure
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>Parts, rubric and files</DialogTitle>
          <DialogDescription>
            Break the question into labelled parts, describe how each part earns marks, and attach
            the source extracts or diagrams students should read alongside it.
          </DialogDescription>
        </DialogHeader>

        {isPending ? <LoadingBlock rows={4} label="Loading the question structure" /> : null}
        {isError ? (
          <ErrorBlock message="We could not load this question." onRetry={() => refetch()} />
        ) : null}

        {data ? (
          <Tabs defaultValue="parts" className="gap-4">
            <TabsList>
              <TabsTrigger value="parts">Parts ({data.parts.length})</TabsTrigger>
              <TabsTrigger value="rubric">Rubric ({data.criteria.length})</TabsTrigger>
              <TabsTrigger value="files">Files ({data.files.length})</TabsTrigger>
            </TabsList>
            <TabsContent value="parts">
              <PartsTab questionId={questionId} parts={data.parts} />
            </TabsContent>
            <TabsContent value="rubric">
              <RubricTab questionId={questionId} parts={data.parts} criteria={data.criteria} />
            </TabsContent>
            <TabsContent value="files">
              <FilesTab questionId={questionId} files={data.files} parts={data.parts} />
            </TabsContent>
          </Tabs>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

function PartsTab({ questionId, parts }: { questionId: string; parts: QuestionPart[] }) {
  const create = useCreateQuestionPart(questionId);
  const remove = useDeleteQuestionPart(questionId);
  const [label, setLabel] = React.useState("");
  const [prompt, setPrompt] = React.useState("");
  const [marks, setMarks] = React.useState("2");
  const [answerKind, setAnswerKind] = React.useState<string>("text");

  function handleAdd() {
    create.mutate(
      { label, prompt, marks: Number(marks), answer_kind: answerKind as AnswerKind },
      {
        onSuccess: () => {
          toast.success("Part added.");
          setLabel("");
          setPrompt("");
          setMarks("2");
        },
        onError: (error) => toast.error(describeError(error, "The part was not added.")),
      },
    );
  }

  return (
    <div className="space-y-4">
      {parts.length === 0 ? (
        <p className="rounded-md border border-dashed border-border p-4 text-sm text-muted-foreground">
          No parts yet. A question without parts is marked as a whole.
        </p>
      ) : (
        <ol className="space-y-2">
          {parts.map((part) => (
            <li
              key={part.id}
              className="flex items-start gap-2 rounded-md border border-border p-2 text-sm"
            >
              <span className="min-w-0 flex-1 space-y-0.5">
                <span className="block font-medium">
                  ({part.label}) · {Number(part.marks)} marks · {part.answer_kind_label}
                </span>
                <span className="block text-xs text-muted-foreground">{part.prompt}</span>
              </span>
              <ConfirmDialog
                trigger={
                  <Button variant="ghost" size="icon" aria-label={`Delete part ${part.label}`}>
                    <Trash2 className="size-4" aria-hidden />
                  </Button>
                }
                title={`Delete part (${part.label})?`}
                description="Any rubric lines attached to this part are removed with it."
                confirmLabel="Delete"
                destructive
                pending={remove.isPending}
                onConfirm={() =>
                  remove.mutate(part.id, {
                    onSuccess: () => toast.success("Part removed."),
                    onError: (error) => toast.error(describeError(error, "The part was kept.")),
                  })
                }
              />
            </li>
          ))}
        </ol>
      )}

      <form
        className="space-y-3 rounded-md border border-border p-3"
        onSubmit={(event) => {
          event.preventDefault();
          handleAdd();
        }}
      >
        <p className="text-sm font-medium">Add a part</p>
        <div className="grid gap-3 sm:grid-cols-3">
          <FormField
            id="part-label"
            label="Label"
            value={label}
            onChange={(event) => setLabel(event.target.value)}
            placeholder="(a)"
            maxLength={12}
            required
          />
          <FormField
            id="part-marks"
            label="Marks"
            type="number"
            min={0.5}
            max={100}
            step="0.5"
            value={marks}
            onChange={(event) => setMarks(event.target.value)}
            required
          />
          <SelectField
            id="part-kind"
            label="Answer kind"
            value={answerKind}
            onValueChange={setAnswerKind}
            options={[...ANSWER_KIND_OPTIONS]}
          />
        </div>
        <div className="space-y-1">
          <Label htmlFor="part-prompt">What must the student answer?</Label>
          <Textarea
            id="part-prompt"
            rows={2}
            value={prompt}
            onChange={(event) => setPrompt(event.target.value)}
            placeholder="Explain the first stage of the working."
            required
          />
        </div>
        <SubmitButton type="submit" pending={create.isPending} disabled={!label || !prompt}>
          Add part
        </SubmitButton>
      </form>
    </div>
  );
}

function RubricTab({
  questionId,
  parts,
  criteria,
}: {
  questionId: string;
  parts: QuestionPart[];
  criteria: MarkingCriterion[];
}) {
  const create = useCreateMarkingCriterion(questionId);
  const remove = useDeleteMarkingCriterion(questionId);
  const [label, setLabel] = React.useState("");
  const [maxMarks, setMaxMarks] = React.useState("1");
  const [guidance, setGuidance] = React.useState("");
  const [part, setPart] = React.useState("whole");

  const partLabel = (partId: string | null) =>
    partId ? `(${parts.find((item) => item.id === partId)?.label ?? "part"})` : "Whole question";

  function handleAdd() {
    create.mutate(
      {
        label,
        max_marks: Number(maxMarks),
        guidance,
        part: part === "whole" ? null : part,
      },
      {
        onSuccess: () => {
          toast.success("Criterion added.");
          setLabel("");
          setMaxMarks("1");
          setGuidance("");
        },
        onError: (error) =>
          toast.error(describeError(error, "The criterion was not added.")),
      },
    );
  }

  return (
    <div className="space-y-4">
      {criteria.length === 0 ? (
        <p className="rounded-md border border-dashed border-border p-4 text-sm text-muted-foreground">
          No rubric yet. Without criteria the marker simply enters a total for each part.
        </p>
      ) : (
        <ul className="space-y-2">
          {criteria.map((criterion) => (
            <li
              key={criterion.id}
              className="flex items-start gap-2 rounded-md border border-border p-2 text-sm"
            >
              <span className="min-w-0 flex-1 space-y-0.5">
                <span className="block font-medium">
                  {criterion.label} · {Number(criterion.max_marks)} marks
                </span>
                <span className="block text-xs text-muted-foreground">
                  {partLabel(criterion.part)}
                  {criterion.guidance ? ` · ${criterion.guidance}` : ""}
                </span>
              </span>
              <ConfirmDialog
                trigger={
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={`Delete criterion ${criterion.label}`}
                  >
                    <Trash2 className="size-4" aria-hidden />
                  </Button>
                }
                title="Delete this criterion?"
                description="Marks already awarded against it stay on the submissions."
                confirmLabel="Delete"
                destructive
                pending={remove.isPending}
                onConfirm={() =>
                  remove.mutate(criterion.id, {
                    onSuccess: () => toast.success("Criterion removed."),
                    onError: (error) =>
                      toast.error(describeError(error, "The criterion was kept.")),
                  })
                }
              />
            </li>
          ))}
        </ul>
      )}

      <form
        className="space-y-3 rounded-md border border-border p-3"
        onSubmit={(event) => {
          event.preventDefault();
          handleAdd();
        }}
      >
        <p className="text-sm font-medium">Add a rubric line</p>
        <FormField
          id="criterion-label"
          label="What earns the marks?"
          value={label}
          onChange={(event) => setLabel(event.target.value)}
          placeholder="Justification references the guideline"
          required
        />
        <div className="grid gap-3 sm:grid-cols-2">
          <FormField
            id="criterion-marks"
            label="Maximum marks"
            type="number"
            min={0.5}
            max={100}
            step="0.5"
            value={maxMarks}
            onChange={(event) => setMaxMarks(event.target.value)}
            required
          />
          <SelectField
            id="criterion-part"
            label="Applies to"
            value={part}
            onValueChange={setPart}
            options={[
              { value: "whole", label: "Whole question" },
              ...parts.map((item) => ({ value: item.id, label: `Part (${item.label})` })),
            ]}
          />
        </div>
        <div className="space-y-1">
          <Label htmlFor="criterion-guidance">Marker guidance (optional)</Label>
          <Textarea
            id="criterion-guidance"
            rows={2}
            value={guidance}
            onChange={(event) => setGuidance(event.target.value)}
            placeholder="Accept equivalent phrasing."
          />
        </div>
        <SubmitButton type="submit" pending={create.isPending} disabled={!label}>
          Add criterion
        </SubmitButton>
      </form>
    </div>
  );
}
function FilesTab({
  questionId,
  files,
  parts,
}: {
  questionId: string;
  files: QuestionStimulusFile[];
  parts: QuestionPart[];
}) {
  const queryClient = useQueryClient();
  const uploadConfig = useUploadConfig();
  const add = useAddQuestionFile(questionId);
  const remove = useDeleteQuestionFile(questionId);

  const [kind, setKind] = React.useState<"stimulus" | "diagram">("stimulus");
  const [title, setTitle] = React.useState("");
  const [description, setDescription] = React.useState("");
  const [part, setPart] = React.useState("whole");
  const [selected, setSelected] = React.useState<File[]>([]);

  // Finalising uploads create the QuestionFile server-side, so the metadata
  // travels with the session context and no second request is needed.
  const uploads = useDirectUpload({
    purpose: "question_file",
    resourceId: questionId,
    context: {
      kind,
      title: title.trim(),
      description,
      part: part === "whole" ? null : part,
    },
  });

  const directEnabled = uploadConfig.data?.mode === "direct";
  const busy = add.isPending || uploads.isUploading;

  function reset() {
    setSelected([]);
    setTitle("");
    setDescription("");
    uploads.reset();
  }

  function handleAdd() {
    const file = selected[0];
    if (!file) {
      toast.error("Choose a file to attach.");
      return;
    }
    const context = {
      kind,
      title: title.trim(),
      description,
      part: part === "whole" ? null : part,
    };

    if (directEnabled) {
      void (async () => {
        try {
          await uploads.run([file]);
          // The record exists now; refresh the question the dialog renders.
          void queryClient.invalidateQueries({ queryKey: queryKeys.question(questionId) });
          void queryClient.invalidateQueries({ queryKey: ["questions"] });
          toast.success("File attached to the question.");
          reset();
        } catch (error) {
          if (error instanceof DirectUploadUnavailableError) {
            // Stale upload config: send the file through the API instead.
            add.mutate(
              { file, ...context },
              {
                onSuccess: () => {
                  toast.success("File attached to the question.");
                  reset();
                },
                onError: (fallbackError) =>
                  toast.error(describeError(fallbackError, "The file was not attached.")),
              },
            );
            return;
          }
          toast.error(describeError(error, "The file was not attached."));
        }
      })();
      return;
    }

    add.mutate(
      { file, ...context },
      {
        onSuccess: () => {
          toast.success("File attached to the question.");
          reset();
        },
        onError: (error) => toast.error(describeError(error, "The file was not attached.")),
      },
    );
  }

  return (
    <div className="space-y-4">
      {files.length === 0 ? (
        <p className="rounded-md border border-dashed border-border p-4 text-sm text-muted-foreground">
          No files yet. Attach a source extract or a diagram students should read alongside the
          question.
        </p>
      ) : (
        <ul className="space-y-2">
          {files.map((file) => (
            <li
              key={file.id}
              className="flex items-start gap-2 rounded-md border border-border p-2 text-sm"
            >
              <span className="min-w-0 flex-1 space-y-0.5">
                <span className="block font-medium">
                  {file.title || file.original_name} · {file.kind_label}
                  {file.part
                    ? ` · part ${parts.find((item) => item.id === file.part)?.label ?? ""}`
                    : ""}
                </span>
                <span className="block text-xs text-muted-foreground">
                  {file.size_bytes > 0 ? `${formatFileSize(file.size_bytes)} · ` : ""}
                  {file.original_name}
                </span>
                {file.description ? (
                  <span className="block text-xs text-muted-foreground">{file.description}</span>
                ) : null}
              </span>
              {file.url ? (
                <Button asChild variant="ghost" size="sm">
                  <a href={file.url} target="_blank" rel="noopener noreferrer">
                    Open
                  </a>
                </Button>
              ) : null}
              <ConfirmDialog
                trigger={
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={`Delete file ${file.title || file.original_name}`}
                  >
                    <Trash2 className="size-4" aria-hidden />
                  </Button>
                }
                title="Delete this file?"
                description="Students will no longer see it with the question. This cannot be undone."
                confirmLabel="Delete"
                destructive
                pending={remove.isPending}
                onConfirm={() =>
                  remove.mutate(file.id, {
                    onSuccess: () => toast.success("File removed."),
                    onError: (error) => toast.error(describeError(error, "The file was kept.")),
                  })
                }
              />
            </li>
          ))}
        </ul>
      )}

      <form
        className="space-y-3 rounded-md border border-border p-3"
        onSubmit={(event) => {
          event.preventDefault();
          handleAdd();
        }}
      >
        <p className="flex items-center gap-2 text-sm font-medium">
          <Paperclip className="size-4" aria-hidden />
          Attach a file
        </p>
        <div className="grid gap-3 sm:grid-cols-2">
          <SelectField
            id="question-file-kind"
            label="Kind"
            value={kind}
            onValueChange={(value) => setKind(value as "stimulus" | "diagram")}
            options={[...FILE_KIND_OPTIONS]}
            disabled={busy}
          />
          <SelectField
            id="question-file-part"
            label="Applies to"
            value={part}
            onValueChange={setPart}
            options={[
              { value: "whole", label: "Whole question" },
              ...parts.map((item) => ({ value: item.id, label: `Part (${item.label})` })),
            ]}
            disabled={busy}
          />
        </div>
        <FormField
          id="question-file-title"
          label="Title (optional)"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          placeholder="Source extract"
          maxLength={180}
          disabled={busy}
        />
        <div className="space-y-1">
          <Label htmlFor="question-file-description">Description (optional)</Label>
          <Textarea
            id="question-file-description"
            rows={2}
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            maxLength={2000}
            disabled={busy}
          />
        </div>
        <FileDropzone
          id="question-file-input"
          files={selected}
          onFilesChange={setSelected}
          multiple={false}
          disabled={busy}
          label="Drop one file here or browse"
        />
        <UploadProgressList items={uploads.items} onCancel={uploads.cancel} />
        <SubmitButton type="submit" pending={busy} disabled={selected.length === 0}>
          Attach file
        </SubmitButton>
      </form>
    </div>
  );
}

