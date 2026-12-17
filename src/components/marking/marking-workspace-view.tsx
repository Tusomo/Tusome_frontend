"use client";

import {
  ArrowLeft,
  Eraser,
  Highlighter,
  MessageSquare,
  Stamp,
  Trash2,
  Underline as UnderlineIcon,
} from "lucide-react";
import Link from "next/link";
import * as React from "react";
import { toast } from "sonner";

import { PageHeader } from "@/components/console/page-header";
import { ErrorBlock, LoadingBlock } from "@/components/console/query-state";
import { AttemptStatusBadge } from "@/components/console/status-badge";
import type { AnnotationRectDraft } from "@/components/marking/annotation-layer";
import { MarkingPanel } from "@/components/marking/marking-panel";
import { SubmissionViewer } from "@/components/marking/submission-viewer";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { describeError } from "@/lib/api/client";
import type {
  AnnotationKind,
  AnnotationStyle,
  MarkingWorkspace,
} from "@/lib/api/types";
import { formatDateTime } from "@/lib/format";
import {
  useCreateAnnotation,
  useDeleteAnnotation,
  useMarkingWorkspace,
  useUpdateAnnotation,
} from "@/lib/query/marking";
import { cn } from "@/lib/utils";

const TOOLS: { kind: AnnotationKind; label: string; icon: typeof Highlighter }[] = [
  { kind: "highlight", label: "Highlight", icon: Highlighter },
  { kind: "underline", label: "Underline", icon: UnderlineIcon },
  { kind: "strikethrough", label: "Strike through", icon: Eraser },
  { kind: "comment", label: "Comment box", icon: MessageSquare },
  { kind: "stamp", label: "Stamp", icon: Stamp },
];

const STYLES: AnnotationStyle[] = ["primary", "warning", "success", "destructive", "muted"];

const SWATCHES: Record<AnnotationStyle, string> = {
  primary: "bg-primary",
  warning: "bg-brand-gold",
  success: "bg-chart-4",
  destructive: "bg-destructive",
  muted: "bg-muted-foreground",
};

export function MarkingWorkspaceView({
  attemptId,
  basePath = "/tutor/marking",
}: {
  attemptId: string;
  basePath?: string;
}) {
  const { data, isPending, isError, refetch } = useMarkingWorkspace(attemptId);

  if (isPending) return <LoadingBlock rows={6} label="Opening the marking workspace" />;
  if (isError || !data) {
    return (
      <ErrorBlock
        message="We could not open this submission. It may still be in progress or belong to another tutor."
        onRetry={() => refetch()}
      />
    );
  }

  return <WorkspaceBody workspace={data} basePath={basePath} />;
}

function WorkspaceBody({
  workspace,
  basePath,
}: {
  workspace: MarkingWorkspace;
  basePath: string;
}) {
  const [pageNumber, setPageNumber] = React.useState(1);
  const [drawKind, setDrawKind] = React.useState<AnnotationKind | null>(null);
  const [style, setStyle] = React.useState<AnnotationStyle>("primary");
  const [selectedId, setSelectedId] = React.useState<string | null>(null);

  const createAnnotation = useCreateAnnotation(workspace.attempt.id);
  const deleteAnnotation = useDeleteAnnotation(workspace.attempt.id);

  const selected = workspace.annotations.find((item) => item.id === selectedId) ?? null;
  const pageCount = workspace.files.filter((file) => file.kind === "answer_page").length;
  const attempt = workspace.attempt;

  function handleDraw(rect: AnnotationRectDraft, kind: AnnotationKind, tone: AnnotationStyle) {
    createAnnotation.mutate(
      {
        kind,
        style: tone,
        geometry: { rect },
        page_number: pageNumber,
        is_visible_to_student: true,
      },
      {
        onSuccess: () => toast.success("Annotation added."),
        onError: (error) =>
          toast.error(describeError(error, "The annotation could not be saved.")),
      },
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button asChild variant="ghost" size="sm">
          <Link href={basePath}>
            <ArrowLeft className="size-4" aria-hidden />
            Marking centre
          </Link>
        </Button>
        <AttemptStatusBadge status={attempt.status} />
      </div>

      <PageHeader
        eyebrow="Submission"
        title={`${attempt.student.full_name} · attempt ${attempt.attempt_number}`}
        description={`${workspace.assessment.title} · ${attempt.submission_method_label} · submitted ${formatDateTime(
          attempt.submitted_at,
        )}`}
      />

      <div className="flex flex-wrap items-center gap-3 rounded-lg border border-border bg-card px-3 py-2 text-sm">
        <span className="tabular-nums">
          {attempt.score} / {attempt.max_score} ({Number(attempt.percentage).toFixed(0)}%)
        </span>
        <span className="text-muted-foreground">
          {pageCount} page{pageCount === 1 ? "" : "s"} · {workspace.annotations.length} annotation
          {workspace.annotations.length === 1 ? "" : "s"}
        </span>
        {workspace.session ? (
          <span className="text-muted-foreground">
            Session with {workspace.session.marker.full_name}
            {workspace.session.completed_at
              ? ` · completed ${formatDateTime(workspace.session.completed_at)}`
              : ""}
          </span>
        ) : null}
      </div>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <div className="space-y-3 xl:sticky xl:top-4 xl:self-start">
          <AnnotationToolbar
            drawKind={drawKind}
            style={style}
            onKindChange={(kind) => {
              setDrawKind(kind);
              setSelectedId(null);
            }}
            onStyleChange={setStyle}
          />

          <SubmissionViewer
            files={workspace.files}
            annotations={workspace.annotations}
            pageNumber={pageNumber}
            onPageChange={setPageNumber}
            drawKind={drawKind}
            style={style}
            selectedId={selectedId}
            onDraw={handleDraw}
            onSelect={(annotation) => {
              setDrawKind(null);
              setSelectedId(annotation.id);
            }}
          />

          {selected ? (
            <AnnotationEditor
              key={selected.id}
              annotationId={selected.id}
              attemptId={attempt.id}
              initialText={selected.text}
              initialMarks={selected.marks_delta}
              initialVisibility={selected.is_visible_to_student}
              onClose={() => setSelectedId(null)}
              onDelete={() => {
                deleteAnnotation.mutate(selected.id, {
                  onSuccess: () => {
                    setSelectedId(null);
                    toast.success("Annotation removed.");
                  },
                  onError: (error) =>
                    toast.error(describeError(error, "The annotation could not be removed.")),
                });
              }}
            />
          ) : null}
        </div>

        <div className="min-w-0">
          <MarkingPanel key={workspace.attempt.id} workspace={workspace} />
        </div>
      </div>
    </div>
  );
}

function AnnotationToolbar({
  drawKind,
  style,
  onKindChange,
  onStyleChange,
}: {
  drawKind: AnnotationKind | null;
  style: AnnotationStyle;
  onKindChange: (kind: AnnotationKind | null) => void;
  onStyleChange: (style: AnnotationStyle) => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-1.5 rounded-lg border border-border bg-card p-2">
      <Button
        type="button"
        size="sm"
        variant={drawKind === null ? "secondary" : "ghost"}
        aria-pressed={drawKind === null}
        onClick={() => onKindChange(null)}
      >
        Browse
      </Button>
      {TOOLS.map((tool) => {
        const Icon = tool.icon;
        const active = drawKind === tool.kind;
        return (
          <Button
            key={tool.kind}
            type="button"
            size="sm"
            variant={active ? "secondary" : "ghost"}
            aria-pressed={active}
            aria-label={tool.label}
            onClick={() => onKindChange(tool.kind)}
          >
            <Icon className="size-4" aria-hidden />
            <span className="hidden sm:inline">{tool.label}</span>
          </Button>
        );
      })}

      <span className="mx-1 h-5 w-px bg-border" aria-hidden />

      <div role="group" aria-label="Annotation colour" className="flex items-center gap-1.5">
        {STYLES.map((tone) => (
          <button
            key={tone}
            type="button"
            aria-label={`${tone} annotation colour`}
            aria-pressed={style === tone}
            onClick={() => onStyleChange(tone)}
            className={cn(
              "flex size-7 items-center justify-center rounded-full border border-border",
              style === tone ? "ring-2 ring-ring ring-offset-1" : "",
            )}
          >
            <span className={cn("block size-3.5 rounded-full", SWATCHES[tone])} />
          </button>
        ))}
      </div>
    </div>
  );
}

function AnnotationEditor({
  annotationId,
  attemptId,
  initialText,
  initialMarks,
  initialVisibility,
  onClose,
  onDelete,
}: {
  annotationId: string;
  attemptId: string;
  initialText: string;
  initialMarks: string | null;
  initialVisibility: boolean;
  onClose: () => void;
  onDelete: () => void;
}) {
  const update = useUpdateAnnotation(attemptId);
  const [text, setText] = React.useState(initialText);
  const [marks, setMarks] = React.useState(initialMarks ?? "");
  const [visible, setVisible] = React.useState(initialVisibility);

  function handleSave() {
    const delta = marks.trim() === "" ? null : Number(marks);
    const marksDelta = delta !== null && Number.isFinite(delta) ? delta : null;
    update.mutate(
      {
        annotationId,
        text,
        marks_delta: marksDelta,
        is_visible_to_student: visible,
      },
      {
        onSuccess: () => toast.success("Annotation saved."),
        onError: (error) =>
          toast.error(describeError(error, "The annotation could not be saved.")),
      },
    );
  }

  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between gap-2 p-3">
        <CardTitle className="text-sm">Annotation</CardTitle>
        <div className="flex items-center gap-1">
          <Button type="button" variant="ghost" size="sm" onClick={onDelete}>
            <Trash2 className="size-4" aria-hidden />
            Delete
          </Button>
          <Button type="button" variant="ghost" size="sm" onClick={onClose}>
            Close
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-3 p-3 pt-0">
        <div className="space-y-1">
          <Label htmlFor="annotation-text">Comment shown on the page</Label>
          <Textarea
            id="annotation-text"
            rows={2}
            value={text}
            onChange={(event) => setText(event.target.value)}
            placeholder="What the student should change here."
          />
        </div>
        <div className="flex flex-wrap items-end gap-3">
          <div className="space-y-1">
            <Label htmlFor="annotation-marks">Marks delta (optional)</Label>
            <Input
              id="annotation-marks"
              type="number"
              step="0.5"
              value={marks}
              onChange={(event) => setMarks(event.target.value)}
              className="w-24"
            />
          </div>
          <div className="flex items-center gap-2">
            <Switch
              id="annotation-visible"
              checked={visible}
              onCheckedChange={setVisible}
              aria-label="Visible to the student"
            />
            <Label htmlFor="annotation-visible">Visible to the student</Label>
          </div>
        </div>
        <Button type="button" size="sm" onClick={handleSave} disabled={update.isPending}>
          Save annotation
        </Button>
      </CardContent>
    </Card>
  );
}
