"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { ShieldCheck } from "lucide-react";
import { useRouter } from "next/navigation";
import * as React from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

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
    <form onSubmit={onSubmit} className="space-y-5" noValidate>
      <FormError message={formError} title="Could not create your account" />

      <div className="grid gap-4 sm:grid-cols-2">
        <FormField
          id="first_name"
          label="First name"
          autoComplete="given-name"
          placeholder="Ada"
          className="h-10"
          error={form.formState.errors.first_name?.message}
          {...form.register("first_name")}
        />
        <FormField
          id="last_name"
          label="Last name"
          autoComplete="family-name"
          placeholder="Lovelace"
          className="h-10"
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
        className="h-10"
        description="You will use this to sign in. Either works — you do not need both."
        error={form.formState.errors.identifier?.message}
        {...form.register("identifier")}
      />

      <FormField
        id="password"
        label="Password"
        type="password"
        autoComplete="new-password"
        className="h-10"
        description="At least 10 characters. Avoid common or purely numeric passwords."
        error={form.formState.errors.password?.message}
        {...form.register("password")}
      />

      <FormField
        id="password_confirm"
        label="Confirm password"
        type="password"
        autoComplete="new-password"
        className="h-10"
        error={form.formState.errors.password_confirm?.message}
        {...form.register("password_confirm")}
      />

      <SubmitButton
        className="h-10 w-full bg-brand-gold text-sr-on-accent hover:bg-brand-gold/90"
        pending={form.formState.isSubmitting}
      >
        Create account
      </SubmitButton>

      <p className="flex items-start gap-2 text-xs text-muted-foreground">
        <ShieldCheck className="mt-0.5 size-3.5 shrink-0" aria-hidden />
        No card required. You can choose your subjects after your account is created.
      </p>
    </form>
  );
}
