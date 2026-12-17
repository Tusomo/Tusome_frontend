"use client";

import { FileText, ImageIcon, ZoomIn, ZoomOut } from "lucide-react";
import * as React from "react";

import { AnnotationLayer, type AnnotationRectDraft } from "@/components/marking/annotation-layer";
import { EmptyBlock } from "@/components/console/query-state";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type {
  AnnotationKind,
  AnnotationStyle,
  AttemptFile,
  SubmissionAnnotation,
} from "@/lib/api/types";

type SubmissionViewerProps = {
  files: AttemptFile[];
  annotations: SubmissionAnnotation[];
  pageNumber: number;
  onPageChange: (page: number) => void;
  drawKind: AnnotationKind | null;
  style: AnnotationStyle;
  selectedId?: string | null;
  onDraw: (
    rect: AnnotationRectDraft,
    kind: AnnotationKind,
    annotationStyle: AnnotationStyle,
  ) => void;
  onSelect: (annotation: SubmissionAnnotation) => void;
};

const ZOOM_STEPS = [1, 1.35, 1.75] as const;

/** The left half of the workspace: the student's pages with the vector overlay. */
export function SubmissionViewer({
  files,
  annotations,
  pageNumber,
  onPageChange,
  drawKind,
  style,
  selectedId = null,
  onDraw,
  onSelect,
}: SubmissionViewerProps) {
  const [zoomIndex, setZoomIndex] = React.useState(0);
  const pages = React.useMemo(
    () => files.filter((file) => file.kind === "answer_page"),
    [files],
  );
  const current = pages.find((file) => file.page_number === pageNumber) ?? pages[0];
  const zoom = ZOOM_STEPS[zoomIndex];

  if (pages.length === 0) {
    return (
      <Card>
        <CardContent className="p-6">
          <EmptyBlock
            icon={ImageIcon}
            title="No pages uploaded"
            description="This student answered online, so their written answers are on the right. Only photographed pages can be annotated."
          />
        </CardContent>
      </Card>
    );
  }

  const isPdf = current.mime_type === "application/pdf";

  return (
    <Card className="overflow-hidden">
      <CardHeader className="flex-row items-center justify-between gap-2 border-b p-3">
        <CardTitle className="flex items-center gap-2 text-sm">
          {isPdf ? (
            <FileText className="size-4" aria-hidden />
          ) : (
            <ImageIcon className="size-4" aria-hidden />
          )}
          Page {current.page_number} of {pages.length}
        </CardTitle>
        <div className="flex items-center gap-1">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label="Zoom out"
            disabled={zoomIndex === 0}
            onClick={() => setZoomIndex((index) => Math.max(0, index - 1))}
          >
            <ZoomOut className="size-4" aria-hidden />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label="Zoom in"
            disabled={zoomIndex === ZOOM_STEPS.length - 1}
            onClick={() =>
              setZoomIndex((index) => Math.min(ZOOM_STEPS.length - 1, index + 1))
            }
          >
            <ZoomIn className="size-4" aria-hidden />
          </Button>
        </div>
      </CardHeader>
      <CardContent className="max-h-[75vh] space-y-3 overflow-auto bg-muted/40 p-3">
        <div
          className="relative mx-auto bg-background shadow-sm"
          style={{ width: `${zoom * 100}%` }}
        >
          {isPdf ? (
            <object
              data={current.url}
              type="application/pdf"
              className="h-[70vh] w-full"
              aria-label={`${current.original_name}, page ${current.page_number}`}
            >
              <p className="p-4 text-sm text-muted-foreground">
                Your browser cannot display this PDF inline.{" "}
                <a href={current.url} target="_blank" rel="noreferrer" className="underline">
                  Open it in a new tab
                </a>
                .
              </p>
            </object>
          ) : (
            // eslint-disable-next-line @next/next/no-img-element -- pages live behind signed URLs
            <img
              src={current.url}
              alt={`Answer sheet page ${current.page_number}`}
              className="block w-full select-none"
              style={current.rotation ? { transform: `rotate(${current.rotation}deg)` } : undefined}
            />
          )}
          {isPdf ? null : (
            <AnnotationLayer
              annotations={annotations}
              pageNumber={current.page_number}
              drawKind={drawKind}
              style={style}
              selectedId={selectedId}
              onDraw={onDraw}
              onSelect={onSelect}
            />
          )}
        </div>

        {pages.length > 1 ? (
          <div className="flex flex-wrap items-center justify-center gap-1">
            {pages.map((file) => (
              <Button
                key={file.id}
                type="button"
                size="sm"
                variant={file.page_number === current.page_number ? "default" : "outline"}
                aria-current={file.page_number === current.page_number ? "true" : undefined}
                onClick={() => onPageChange(file.page_number)}
              >
                {file.page_number}
              </Button>
            ))}
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}
