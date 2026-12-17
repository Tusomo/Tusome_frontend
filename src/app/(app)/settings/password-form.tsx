"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { FormError } from "@/components/forms/form-error";
import { FormField } from "@/components/forms/form-field";
import { SubmitButton } from "@/components/forms/submit-button";
import { ApiRequestError, apiRequest, toFieldErrors } from "@/lib/api/client";
import {
  changePasswordSchema,
  type ChangePasswordValues,
} from "@/lib/validation/auth";

export function PasswordForm() {
  const form = useForm<ChangePasswordValues>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: {
      current_password: "",
      new_password: "",
      confirm_new_password: "",
    },
  });

  const onSubmit = form.handleSubmit(async (values) => {
    try {
      await apiRequest<null>("/api/auth/password/change", {
        method: "POST",
        body: values,
      });
      toast.success("Password changed. Use it next time you sign in.");
      form.reset();
    } catch (error) {
      const fields = toFieldErrors(error);
      if (fields.current_password) {
        form.setError("current_password", { message: fields.current_password });
      }
      if (fields.new_password) {
        form.setError("new_password", { message: fields.new_password });
      }
      if (error instanceof ApiRequestError && Object.keys(fields).length === 0) {
        form.setError("root", { message: error.message });
      }
    }
  });

  return (
    <form onSubmit={onSubmit} className="space-y-4" noValidate>
      <FormError
        message={form.formState.errors.root?.message}
        title="Could not change your password"
      />

      <FormField
        id="current-password"
        label="Current password"
        type="password"
        autoComplete="current-password"
        error={form.formState.errors.current_password?.message}
        {...form.register("current_password")}
      />

      <div className="grid gap-4 sm:grid-cols-2">
        <FormField
          id="new-password"
          label="New password"
          type="password"
          autoComplete="new-password"
          description="At least 10 characters."
          error={form.formState.errors.new_password?.message}
          {...form.register("new_password")}
        />
        <FormField
          id="confirm-new-password"
          label="Confirm new password"
          type="password"
          autoComplete="new-password"
          error={form.formState.errors.confirm_new_password?.message}
          {...form.register("confirm_new_password")}
        />
      </div>

      <SubmitButton pending={form.formState.isSubmitting}>
        Update password
      </SubmitButton>
    </form>
  );
}
