"use client";

import { Badge } from "@/components/ui/badge";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import type { BillingCatalogItem } from "@/lib/api/types";

import { SubjectChoiceTile } from "./subject-choice-tile";

type SubjectCartProps = {
  id: string;
  subjects: BillingCatalogItem[];
  selected: string[];
  durationWeeks: number;
  /** Active package sizes; a selected cart without one cannot be quoted. */
  packageSizes?: number[];
  onToggle: (subjectId: string) => void;
  disabled?: boolean;
  error?: string;
  description?: string;
};

/** Plain subject picker; the active package tier for the cart sets the total. */
export function SubjectCart({
  id,
  subjects,
  selected,
  durationWeeks,
  packageSizes = [],
  onToggle,
  disabled = false,
  error,
  description,
}: SubjectCartProps) {
  const totalSelected = subjects.filter((subject) => selected.includes(subject.id)).length;
  const missingTier = totalSelected > 0 && !packageSizes.includes(totalSelected);

  return (
    <Field data-invalid={Boolean(error)}>
      <div className="flex flex-wrap items-end justify-between gap-2">
        <FieldLabel id={`${id}-label`}>Subjects</FieldLabel>
        <Badge variant={totalSelected > 0 ? "default" : "secondary"}>
          {totalSelected} selected
        </Badge>
      </div>
      <ul
        aria-labelledby={`${id}-label`}
        aria-describedby={error ? `${id}-error` : `${id}-description`}
        className="grid max-h-72 gap-2 overflow-y-auto rounded-xl border border-border p-2 sm:max-h-[22rem] sm:grid-cols-2"
      >
        {subjects.length === 0 ? (
          <li className="p-3 text-sm text-muted-foreground">
            No subjects are available yet. Ask an administrator to add subjects first.
          </li>
        ) : null}
        {subjects.map((subject) => (
          <li key={subject.id} className="min-w-0">
            <SubjectChoiceTile
              subject={subject}
              selected={selected.includes(subject.id)}
              disabled={disabled}
              onToggle={onToggle}
            />
          </li>
        ))}
      </ul>
      <FieldDescription id={`${id}-description`}>
        {description ??
          `Choose the subjects you need for ${durationWeeks} week${
            durationWeeks === 1 ? "" : "s"
          }. The package total for that cart size is charged once.`}
      </FieldDescription>
      {missingTier ? (
        <p className="text-sm text-destructive">
          No package price is set for {totalSelected} subject
          {totalSelected === 1 ? "" : "s"} yet. Choose another number of subjects or ask an
          administrator to add that package.
        </p>
      ) : null}
      {error ? <FieldError id={`${id}-error`} errors={[{ message: error }]} /> : null}
    </Field>
  );
}
