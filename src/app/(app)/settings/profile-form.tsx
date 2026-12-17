"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { FormError } from "@/components/forms/form-error";
import { FormField } from "@/components/forms/form-field";
import { SubmitButton } from "@/components/forms/submit-button";
import { ApiRequestError, apiRequest, toFieldErrors } from "@/lib/api/client";
import type { User } from "@/lib/api/types";
import { profileSchema, type ProfileValues } from "@/lib/validation/auth";

type ProfileFormProps = {
  user: User;
};

export function ProfileForm({ user }: ProfileFormProps) {
  const router = useRouter();

  const form = useForm<ProfileValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      first_name: user.first_name,
      last_name: user.last_name,
    },
  });

  const onSubmit = form.handleSubmit(async (values) => {
    try {
      await apiRequest<User>("/api/auth/profile", {
        method: "PATCH",
        body: values,
      });
      toast.success("Profile updated.");
      router.refresh();
    } catch (error) {
      const fields = toFieldErrors(error);
      if (fields.first_name) {
        form.setError("first_name", { message: fields.first_name });
      }
      if (fields.last_name) {
        form.setError("last_name", { message: fields.last_name });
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
        title="Could not save your profile"
      />

      <div className="grid gap-4 sm:grid-cols-2">
        <FormField
          id="profile-first-name"
          label="First name"
          autoComplete="given-name"
          error={form.formState.errors.first_name?.message}
          {...form.register("first_name")}
        />
        <FormField
          id="profile-last-name"
          label="Last name"
          autoComplete="family-name"
          error={form.formState.errors.last_name?.message}
          {...form.register("last_name")}
        />
      </div>

      <SubmitButton pending={form.formState.isSubmitting}>Save changes</SubmitButton>
    </form>
  );
}
