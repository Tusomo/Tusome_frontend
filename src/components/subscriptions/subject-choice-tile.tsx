"use client";

import { BookOpen } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import type { BillingCatalogItem } from "@/lib/api/types";
import { cn } from "@/lib/utils";

type SubjectChoiceTileProps = {
  subject: BillingCatalogItem;
  selected: boolean;
  onToggle: (subjectId: string) => void;
  disabled?: boolean;
};

/** One plain subject choice; the package tier for the cart sets the total. */
export function SubjectChoiceTile({
  subject,
  selected,
  onToggle,
  disabled = false,
}: SubjectChoiceTileProps) {
  const inputId = `subject-choice-${subject.id}`;

  return (
    <div
      className={cn(
        "flex items-start gap-3 rounded-xl border border-border bg-background p-3 transition-colors",
        "focus-within:ring-3 focus-within:ring-ring/40",
        selected && "border-primary bg-primary/5 shadow-sm",
        disabled && "opacity-70",
        !selected && !disabled && "hover:bg-muted/60",
      )}
    >
      <Checkbox
        id={inputId}
        checked={selected}
        disabled={disabled}
        onCheckedChange={() => onToggle(subject.id)}
        aria-label={`${selected ? "Remove" : "Add"} ${subject.name}`}
      />
      <label
        htmlFor={inputId}
        className={cn(
          "flex min-w-0 flex-1 items-start gap-3",
          !disabled ? "cursor-pointer" : "cursor-not-allowed",
        )}
      >
        <span
          aria-hidden
          className={cn(
            "flex size-9 shrink-0 items-center justify-center rounded-lg",
            selected ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground",
          )}
        >
          <BookOpen className="size-4" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex items-start justify-between gap-2">
            <span className="min-w-0">
              <span className="block truncate text-sm font-medium">{subject.name}</span>
              <span className="block text-xs text-muted-foreground">{subject.code}</span>
            </span>
            <Badge variant={selected ? "default" : "secondary"}>Covered by package</Badge>
          </span>
        </span>
      </label>
    </div>
  );
}
