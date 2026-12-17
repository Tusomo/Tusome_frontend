"use client";

import * as React from "react";

import type {
  AnnotationKind,
  AnnotationStyle,
  SubmissionAnnotation,
} from "@/lib/api/types";
import { cn } from "@/lib/utils";

export const RECT_KINDS: AnnotationKind[] = [
  "highlight",
  "underline",
  "strikethrough",
  "stamp",
  "comment",
];

/** Semantic tokens only: annotation colours must survive the dark theme. */
export const ANNOTATION_STYLES: Record<AnnotationStyle, { box: string; stroke: string }> = {
  primary: { box: "border-primary bg-primary/15 text-primary", stroke: "text-primary" },
  warning: { box: "border-brand-gold bg-brand-gold/15 text-brand-gold", stroke: "text-brand-gold" },
  success: { box: "border-chart-4 bg-chart-4/15 text-chart-4", stroke: "text-chart-4" },
  destructive: {
    box: "border-destructive bg-destructive/15 text-destructive",
    stroke: "text-destructive",
  },
  muted: {
    box: "border-muted-foreground bg-muted text-muted-foreground",
    stroke: "text-muted-foreground",
  },
};

export type AnnotationRectDraft = { x: number; y: number; w: number; h: number };

type AnnotationLayerProps = {
  annotations: SubmissionAnnotation[];
  pageNumber: number;
  /** The tool selected in the toolbar, or ``null`` for browse-only. */
  drawKind: AnnotationKind | null;
  style: AnnotationStyle;
  selectedId?: string | null;
  onDraw: (rect: AnnotationRectDraft, kind: AnnotationKind, style: AnnotationStyle) => void;
  onSelect: (annotation: SubmissionAnnotation) => void;
};

function clamp(value: number): number {
  return Math.min(1, Math.max(0, value));
}

/**
 * Vector overlay for one page. Coordinates are fractions of the rendered page,
 * so a mark lands in the same place at every zoom level and on every device.
 */
export function AnnotationLayer({
  annotations,
  pageNumber,
  drawKind,
  style,
  selectedId = null,
  onDraw,
  onSelect,
}: AnnotationLayerProps) {
  const surface = React.useRef<HTMLDivElement | null>(null);
  const [draft, setDraft] = React.useState<AnnotationRectDraft | null>(null);
  const start = React.useRef<{ x: number; y: number } | null>(null);

  const canDraw = drawKind !== null && RECT_KINDS.includes(drawKind);

  function pointFrom(event: React.PointerEvent<HTMLDivElement>) {
    const box = surface.current?.getBoundingClientRect();
    if (!box || box.width === 0 || box.height === 0) return null;
    return {
      x: clamp((event.clientX - box.left) / box.width),
      y: clamp((event.clientY - box.top) / box.height),
    };
  }

  function handlePointerDown(event: React.PointerEvent<HTMLDivElement>) {
    if (!canDraw || !drawKind) return;
    const point = pointFrom(event);
    if (!point) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    start.current = point;
    setDraft({ x: point.x, y: point.y, w: 0, h: 0 });
  }

  function handlePointerMove(event: React.PointerEvent<HTMLDivElement>) {
    if (!start.current) return;
    const point = pointFrom(event);
    if (!point) return;
    const origin = start.current;
    setDraft({
      x: Math.min(origin.x, point.x),
      y: Math.min(origin.y, point.y),
      w: Math.abs(point.x - origin.x),
      h: Math.abs(point.y - origin.y),
    });
  }

  function handlePointerUp() {
    const shape = draft;
    const tool = drawKind;
    start.current = null;
    setDraft(null);
    if (!shape || !tool || shape.w < 0.01 || shape.h < 0.01) return;
    onDraw(shape, tool, style);
  }

  const rows = annotations.filter((item) => item.page_number === pageNumber);

  return (
    <div
      ref={surface}
      data-page={pageNumber}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      className={cn(
        "absolute inset-0 touch-none",
        canDraw ? "cursor-crosshair" : "pointer-events-none",
      )}
    >
      {rows.map((item) => {
        const rect = item.geometry.rect;
        const tone = ANNOTATION_STYLES[item.style] ?? ANNOTATION_STYLES.primary;
        const selected = item.id === selectedId;

        if (rect) {
          return (
            <button
              key={item.id}
              type="button"
              aria-label={`${item.kind_label} on page ${item.page_number}${
                item.text ? `: ${item.text}` : ""
              }`}
              onClick={() => onSelect(item)}
              style={{
                left: `${rect.x * 100}%`,
                top: `${rect.y * 100}%`,
                width: `${rect.w * 100}%`,
                height: `${rect.h * 100}%`,
              }}
              className={cn(
                "pointer-events-auto absolute rounded-sm border-2",
                tone.box,
                selected ? "ring-2 ring-ring ring-offset-1" : "",
                item.kind === "highlight" ? "mix-blend-multiply dark:mix-blend-screen" : "",
                item.kind === "underline" ? "rounded-none border-x-0 border-t-0 border-b-4" : "",
                item.kind === "strikethrough" ? "border-x-0 border-t-0 bg-transparent" : "",
              )}
            />
          );
        }

        const points = item.geometry.points ?? [];
        if (points.length < 2) return null;

        return (
          <button
            key={item.id}
            type="button"
            aria-label={`${item.kind_label} on page ${item.page_number}`}
            onClick={() => onSelect(item)}
            className={cn(
              "pointer-events-auto absolute inset-0",
              selected ? "ring-2 ring-ring" : "",
            )}
          >
            <svg
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              className={cn("size-full", tone.stroke)}
              aria-hidden
            >
              <polyline
                points={points.map(([x, y]) => `${x * 100},${y * 100}`).join(" ")}
                fill="none"
                stroke="currentColor"
                strokeWidth={1.2}
                strokeLinecap="round"
                strokeLinejoin="round"
                vectorEffect="non-scaling-stroke"
              />
            </svg>
          </button>
        );
      })}

      {draft ? (
        <div
          aria-hidden
          style={{
            left: `${draft.x * 100}%`,
            top: `${draft.y * 100}%`,
            width: `${draft.w * 100}%`,
            height: `${draft.h * 100}%`,
          }}
          className={cn(
            "pointer-events-none absolute rounded-sm border-2 border-dashed",
            ANNOTATION_STYLES[style]?.box ?? ANNOTATION_STYLES.primary.box,
          )}
        />
      ) : null}
    </div>
  );
}
