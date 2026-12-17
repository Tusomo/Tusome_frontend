"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Info } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import * as React from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { FormError } from "@/components/forms/form-error";
import { FormField } from "@/components/forms/form-field";
import { SubmitButton } from "@/components/forms/submit-button";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { ApiRequestError, apiRequest, toFieldErrors } from "@/lib/api/client";
import type { User } from "@/lib/api/types";
import { destinationFor } from "@/lib/auth/roles";
import { DEMO_ACCOUNTS, DEMO_PASSWORD, isDemoMode } from "@/lib/demo/config";
import { loginSchema, type LoginValues } from "@/lib/validation/auth";

const KNOWN_FIELDS = ["identifier", "password", "non_field_errors", "detail"] as const;

export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  // Deep link captured by the middleware when a session expired, e.g. "/tutor/classes".
  const requestedPath = searchParams.get("next");
  // Set by the middleware when the refresh token was rejected, so a visitor who
  // was signed out mid-visit sees why instead of a bare form.
  const sessionEnded = searchParams.get("reason") === "session-ended";

  const [formError, setFormError] = React.useState<string | null>(null);

  const form = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { identifier: "", password: "" },
  });

  const onSubmit = form.handleSubmit(async (values) => {
    setFormError(null);

    try {
      const user = await apiRequest<User>("/api/auth/login", {
        method: "POST",
        body: values,
      });

      toast.success("Signed in successfully.");
      router.replace(destinationFor(user.role_slugs, requestedPath));
      router.refresh();
    } catch (error) {
      const fields = toFieldErrors(error);

      for (const [field, message] of Object.entries(fields)) {
        if ((KNOWN_FIELDS as readonly string[]).includes(field)) {
          if (field === "identifier" || field === "password") {
            form.setError(field, { message });
          } else {
            setFormError(message);
          }
        }
      }

      if (error instanceof ApiRequestError && Object.keys(fields).length === 0) {
        setFormError(error.message);
      } else if (!(error instanceof ApiRequestError)) {
        setFormError("Unable to reach the server. Check your connection and retry.");
      }
    }
  });

  return (
    <form onSubmit={onSubmit} className="space-y-5" noValidate>
      {sessionEnded ? (
        <Alert role="status">
          <Info aria-hidden />
          <AlertTitle>Please sign in again</AlertTitle>
          <AlertDescription>
            Your session ended — it timed out, or the account signed in somewhere else. Sign in
            again to pick up where you left off.
          </AlertDescription>
        </Alert>
      ) : null}

      {isDemoMode() ? (
        <Alert role="note">
          <Info aria-hidden />
          <AlertTitle>Demo mode</AlertTitle>
          <AlertDescription>
            <span>
              This build runs on seeded demo data — no server needed. Pick an account and the
              password <code className="font-mono">{DEMO_PASSWORD}</code> is filled in for you.
            </span>
            <ul className="mt-2 space-y-1">
              {DEMO_ACCOUNTS.map((account) => (
                <li key={account.id}>
                  <button
                    type="button"
                    className="underline underline-offset-2"
                    onClick={() => {
                      form.setValue("identifier", account.email, { shouldValidate: true });
                      form.setValue("password", DEMO_PASSWORD, { shouldValidate: true });
                    }}
                  >
                    {account.label} · {account.email}
                  </button>
                </li>
              ))}
            </ul>
          </AlertDescription>
        </Alert>
      ) : null}

      <FormError message={formError} title="Could not sign you in" />

      <FormField
        id="identifier"
        label="Email or phone number"
        type="text"
        autoComplete="username"
        placeholder="you@example.com or 0772 123 456"
        className="h-10"
        error={form.formState.errors.identifier?.message}
        {...form.register("identifier")}
      />

      <FormField
        id="password"
        label="Password"
        type="password"
        autoComplete="current-password"
        placeholder="Your password"
        className="h-10"
        error={form.formState.errors.password?.message}
        {...form.register("password")}
      />

      <SubmitButton
        className="h-10 w-full bg-brand-gold text-sr-on-accent hover:bg-brand-gold/90"
        pending={form.formState.isSubmitting}
      >
        Sign in
      </SubmitButton>
    </form>
  );
}
