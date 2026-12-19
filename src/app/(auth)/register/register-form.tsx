"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import * as React from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { AuthDivider, GoogleAuthButton } from "@/components/auth/google-auth-button";
import { FormError } from "@/components/forms/form-error";
import { FormField } from "@/components/forms/form-field";
import { SubmitButton } from "@/components/forms/submit-button";
import { ApiRequestError, apiRequest, toFieldErrors } from "@/lib/api/client";
import type { User } from "@/lib/api/types";
import { registerSchema, type RegisterValues } from "@/lib/validation/auth";

const FIELD_NAMES = [
  "first_name",
  "last_name",
  "identifier",
  "password",
  "password_confirm",
] as const;

const INPUT_CLASS =
  "h-9.5 rounded-[11px] border-[#2D7A4D] bg-[#EAF6ED] text-[#092414] placeholder:text-[#547A63] dark:border-[#2D7A4D] dark:bg-[#EAF6ED] dark:text-[#092414]";

export function RegisterForm() {
  const router = useRouter();
  const [formError, setFormError] = React.useState<string | null>(null);

  const form = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      first_name: "",
      last_name: "",
      identifier: "",
      password: "",
      password_confirm: "",
    },
  });

  const onSubmit = form.handleSubmit(async (values) => {
    setFormError(null);

    try {
      await apiRequest<User>("/api/auth/register", {
        method: "POST",
        body: values,
      });

      toast.success("Account created. Choose your subjects to start revising.");
      router.push("/login");
    } catch (error) {
      const fields = toFieldErrors(error);

      for (const [field, message] of Object.entries(fields)) {
        if ((FIELD_NAMES as readonly string[]).includes(field)) {
          form.setError(field as (typeof FIELD_NAMES)[number], { message });
        } else {
          setFormError(message);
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
    <form onSubmit={onSubmit} className="space-y-3" noValidate>
      <FormError message={formError} title="Could not create your account" />

      <div className="grid gap-3 sm:grid-cols-2">
        <FormField
          id="first_name"
          label="First name"
          autoComplete="given-name"
          placeholder="Ada"
          className={INPUT_CLASS}
          error={form.formState.errors.first_name?.message}
          {...form.register("first_name")}
        />
        <FormField
          id="last_name"
          label="Last name"
          autoComplete="family-name"
          placeholder="Lovelace"
          className={INPUT_CLASS}
          error={form.formState.errors.last_name?.message}
          {...form.register("last_name")}
        />
      </div>

      <FormField
        id="identifier"
        label="Email or phone number"
        type="text"
        autoComplete="username"
        placeholder="you@example.com or 0772 123 456"
        className={INPUT_CLASS}
        description="Either works — you do not need both."
        error={form.formState.errors.identifier?.message}
        {...form.register("identifier")}
      />

      <div className="space-y-1.5">
        <div className="grid gap-3 sm:grid-cols-2">
          <FormField
            id="password"
            label="Password"
            type="password"
            autoComplete="new-password"
            placeholder="••••••••••"
            className={INPUT_CLASS}
            error={form.formState.errors.password?.message}
            {...form.register("password")}
          />
          <FormField
            id="password_confirm"
            label="Confirm password"
            type="password"
            autoComplete="new-password"
            placeholder="••••••••••"
            className={INPUT_CLASS}
            error={form.formState.errors.password_confirm?.message}
            {...form.register("password_confirm")}
          />
        </div>
        <p className="text-xs text-[#264D36]">
          At least 10 characters. Avoid common or purely numeric passwords.
        </p>
      </div>

      <SubmitButton
        className="h-10 w-full rounded-full border border-[#13502D] bg-[#FFD926] text-sm font-semibold text-[#092414] transition-all hover:bg-[#F5CC14] active:scale-[0.98]"
        pending={form.formState.isSubmitting}
      >
        Create free account
      </SubmitButton>

      <AuthDivider label="or" />

      <GoogleAuthButton className="h-10" />

      <p className="text-center text-[11px] text-[#264D36]">
        No card required. Pick your subjects after creating your account.
      </p>
    </form>
  );
}
