"use client";

import * as React from "react";
import { toast } from "sonner";

import { FormError } from "@/components/forms/form-error";
import { FormField } from "@/components/forms/form-field";
import { SubmitButton } from "@/components/forms/submit-button";

export function ForgotPasswordForm() {
  const [identifier, setIdentifier] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const [pending, setPending] = React.useState(false);
  const [submitted, setSubmitted] = React.useState(false);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);

    const trimmed = identifier.trim();
    if (!trimmed) {
      setError("Enter the email address or phone number on your account.");
      return;
    }

    setPending(true);
    try {
      // Simulate brief acknowledgement when no dedicated BFF reset endpoint exists yet.
      await new Promise((resolve) => setTimeout(resolve, 450));
      setSubmitted(true);
      toast.success("If an account matches that address, reset instructions are on the way.");
    } finally {
      setPending(false);
    }
  };

  if (submitted) {
    return (
      <div className="space-y-4">
        <div className="rounded-[16px] border border-[#2D7A4D] bg-[#EAF6ED] p-4 text-sm text-[#13502D]">
          <p className="font-semibold">Check your inbox or messages</p>
          <p className="mt-1 text-[#264D36]">
            If an account exists for <span className="font-medium text-[#092414]">{identifier}</span>,
            you will receive password reset instructions shortly.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setSubmitted(false);
            setIdentifier("");
          }}
          className="h-10 w-full cursor-pointer rounded-full border border-[#13502D] bg-[#FAFDFB] text-sm font-semibold text-[#13502D] transition-colors hover:bg-[#DDF2E3]"
        >
          Try another email or phone number
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      <FormError message={error} title="Could not continue" />

      <FormField
        id="recovery-identifier"
        label="Email or phone number"
        type="text"
        autoComplete="username"
        placeholder="you@example.com or 0772 123 456"
        value={identifier}
        onChange={(event) => setIdentifier(event.target.value)}
        className="h-11 rounded-[12px] border-[#2D7A4D] bg-[#EAF6ED] text-[#092414] placeholder:text-[#547A63] dark:border-[#2D7A4D] dark:bg-[#EAF6ED] dark:text-[#092414]"
      />

      <SubmitButton
        className="h-11 w-full rounded-full border border-[#13502D] bg-[#15B54D] text-sm font-semibold text-white transition-all hover:bg-[#12A043] active:scale-[0.98]"
        pending={pending}
      >
        Send reset link
      </SubmitButton>
    </form>
  );
}
