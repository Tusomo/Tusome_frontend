"use client";

import * as React from "react";

import { PasswordInput } from "@/components/forms/password-input";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";

type FormFieldProps = {
  id: string;
  label: string;
  error?: string;
  description?: string;
} & Omit<React.ComponentProps<typeof Input>, "id">;

/** Label + input + inline error, wired for accessibility. */
export function FormField({
  id,
  label,
  error,
  description,
  type,
  ...inputProps
}: FormFieldProps) {
  const describedBy = error
    ? `${id}-error`
    : description
      ? `${id}-description`
      : undefined;

  return (
    <Field data-invalid={Boolean(error)}>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      {type === "password" ? (
        <PasswordInput
          id={id}
          aria-invalid={Boolean(error)}
          aria-describedby={describedBy}
          {...inputProps}
        />
      ) : (
        <Input
          id={id}
          type={type}
          aria-invalid={Boolean(error)}
          aria-describedby={describedBy}
          {...inputProps}
        />
      )}
      {description ? (
        <FieldDescription id={`${id}-description`}>{description}</FieldDescription>
      ) : null}
      {error ? <FieldError id={`${id}-error`} errors={[{ message: error }]} /> : null}
    </Field>
  );
}
