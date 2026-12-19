"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Info } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import * as React from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { AuthDivider, GoogleAuthButton } from "@/components/auth/google-auth-button";
import { FormError } from "@/components/forms/form-error";
import { FormField } from "@/components/forms/form-field";
import { PasswordInput } from "@/components/forms/password-input";
import { SubmitButton } from "@/components/forms/submit-button";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Label } from "@/components/ui/label";
import { ApiRequestError, apiRequest, toFieldErrors } from "@/lib/api/client";
import type { User } from "@/lib/api/types";
import { destinationFor } from "@/lib/auth/roles";
import { DEMO_ACCOUNTS, DEMO_PASSWORD, isDemoMode } from "@/lib/demo/config";
import { loginSchema, type LoginValues } from "@/lib/validation/auth";

const KNOWN_FIELDS = ["identifier", "password", "non_field_errors", "detail"] as const;

export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const requestedPath = searchParams.get("next");
  const sessionEnded = searchParams.get("reason") === "session-ended";

  const [formError, setFormError] = React.useState<string | null>(null);
  const [keepSignedIn, setKeepSignedIn] = React.useState(true);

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

  const passwordError = form.formState.errors.password?.message;

  return (
    <form onSubmit={onSubmit} className="space-y-4" noValidate>
      {sessionEnded ? (
        <Alert role="status" className="border-[#2D7A4D] bg-[#EAF6ED] text-[#13502D]">
          <Info aria-hidden />
          <AlertTitle>Please sign in again</AlertTitle>
          <AlertDescription className="text-[#264D36]">
            Your session ended — it timed out, or the account signed in somewhere else. Sign in
            again to pick up where you left off.
          </AlertDescription>
        </Alert>
      ) : null}

      {isDemoMode() ? (
        <Alert role="note" className="border-[#2D7A4D] bg-[#EAF6ED] text-[#13502D]">
          <Info aria-hidden />
          <AlertTitle>Demo mode</AlertTitle>
          <AlertDescription className="text-[#264D36]">
            <span>
              This build runs on seeded demo data — no server needed. Pick an account and the
              password <code className="font-mono font-semibold">{DEMO_PASSWORD}</code> is filled
              in for you.
            </span>
            <ul className="mt-2 space-y-1">
              {DEMO_ACCOUNTS.map((account) => (
                <li key={account.id}>
                  <button
                    type="button"
                    className="cursor-pointer font-medium text-[#13502D] underline underline-offset-2 hover:text-[#15B54D]"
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
        className="h-11 rounded-[12px] border-[#2D7A4D] bg-[#EAF6ED] text-[#092414] placeholder:text-[#547A63] dark:border-[#2D7A4D] dark:bg-[#EAF6ED] dark:text-[#092414]"
        error={form.formState.errors.identifier?.message}
        {...form.register("identifier")}
      />

      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <Label htmlFor="password" className="text-[13px] font-medium text-[#13502D]">
            Password
          </Label>
          <Link
            href="/forgot-password"
            className="text-xs font-semibold text-[#15B54D] underline-offset-4 transition-colors hover:text-[#13502D] hover:underline focus-visible:ring-3 focus-visible:ring-[#15B54D]/40 focus-visible:outline-none"
          >
            Forgot password?
          </Link>
        </div>
        <PasswordInput
          id="password"
          autoComplete="current-password"
          placeholder="Your password"
          aria-invalid={Boolean(passwordError)}
          aria-describedby={passwordError ? "password-error" : undefined}
          className="h-11 rounded-[12px] border-[#2D7A4D] bg-[#EAF6ED] text-[#092414] placeholder:text-[#547A63] dark:border-[#2D7A4D] dark:bg-[#EAF6ED] dark:text-[#092414]"
          {...form.register("password")}
        />
        {passwordError ? (
          <p id="password-error" role="alert" className="text-xs text-destructive">
            {passwordError}
          </p>
        ) : null}
      </div>

      <label className="flex cursor-pointer items-center gap-2.5 select-none">
        <input
          type="checkbox"
          checked={keepSignedIn}
          onChange={(e) => setKeepSignedIn(e.target.checked)}
          className="size-4 rounded border-[#2D7A4D] accent-[#15B54D]"
        />
        <span className="text-[13px] text-[#264D36]">Keep me signed in on this device</span>
      </label>

      <SubmitButton
        className="h-11 w-full rounded-full border border-[#13502D] bg-[#15B54D] text-sm font-semibold text-white transition-all hover:bg-[#12A043] active:scale-[0.98]"
        pending={form.formState.isSubmitting}
      >
        Sign in
      </SubmitButton>

      <AuthDivider label="or" />

      <GoogleAuthButton />
    </form>
  );
}
