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
    <Alert
      variant="destructive"
      className="border-red-300 bg-red-50 text-red-900 [&_[data-slot=alert-description]]:text-red-800"
    >
      <AlertCircle className="size-4 text-red-600" aria-hidden />
      <AlertTitle className="font-semibold text-red-950">{title}</AlertTitle>
      <AlertDescription>{message ?? children}</AlertDescription>
    </Alert>
  );
}
