"use client";

import { AlertCircle } from "lucide-react";
import type { ReactNode } from "react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

type FormErrorProps = {
  title?: string;
  message?: string | null;
  children?: ReactNode;
};

/** Inline, non-blocking error banner used above submit buttons. */
export function FormError({ title = "Something went wrong", message, children }: FormErrorProps) {
  if (!message && !children) return null;

  return (
    <Alert variant="destructive">
      <AlertCircle className="size-4" aria-hidden />
      <AlertTitle>{title}</AlertTitle>
      <AlertDescription>{message ?? children}</AlertDescription>
    </Alert>
  );
}
