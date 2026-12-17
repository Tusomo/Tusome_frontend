"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { apiFetch } from "@/lib/api/client";
import type {
  AdminUser,
  Paginated,
  RoleDetail,
  StudentProfile,
  UserDetail,
} from "@/lib/api/types";

import { queryKeys, toQueryString, type ListParams } from "./keys";

/* ------------------------------------------------------------------ reads */

export function useUsers(params: ListParams = {}) {
  return useQuery({
    queryKey: queryKeys.users(params),
    queryFn: () => apiFetch<Paginated<AdminUser>>(`/users/${toQueryString(params)}`),
  });
}

export function useRoles() {
  return useQuery({
    queryKey: queryKeys.roles,
    queryFn: () => apiFetch<RoleDetail[]>("/roles/"),
    staleTime: 10 * 60_000,
  });
}

export function useStudentProfile() {
  return useQuery({
    queryKey: queryKeys.studentProfile,
    queryFn: () => apiFetch<StudentProfile>("/me/student-profile/"),
  });
}

/* -------------------------------------------------------------- mutations */

export type CreateUserInput = {
  email: string;
  first_name: string;
  last_name: string;
  password: string;
  password_confirm: string;
  roles: string[];
  phone?: string;
  academic_level?: string;
  qualification?: string;
};

export function useCreateUser() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: CreateUserInput) =>
      apiFetch<UserDetail>("/users/create/", { method: "POST", body: input }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["users"] });
      queryClient.invalidateQueries({ queryKey: ["tutors"] });
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboard });
    },
  });
}

export function useSetUserActive() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, isActive, reason }: { id: string; isActive: boolean; reason?: string }) =>
      apiFetch<UserDetail>(`/users/${id}/activation/`, {
        method: "POST",
        body: { is_active: isActive, reason: reason ?? "" },
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["users"] });
      queryClient.invalidateQueries({ queryKey: ["tutors"] });
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboard });
    },
  });
}

export type StudentProfileInput = {
  academic_level: string;
  subject_ids?: string[];
};

export function useUpdateStudentProfile() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: StudentProfileInput) =>
      apiFetch<StudentProfile>("/me/student-profile/", {
        method: "PATCH",
        body: input,
      }),
    onSuccess: (profile) => {
      queryClient.setQueryData(queryKeys.studentProfile, profile);
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboard });
      queryClient.invalidateQueries({ queryKey: queryKeys.profile });
    },
  });
}

export type OnboardingInput = {
  academic_level: string;
  /** Optional legacy subject picks; the wizard omits them — the cart owns subjects. */
  subject_ids?: string[];
  /** Optional starting plan; stored on the profile as `preferred_plan`. */
  plan_id?: string | null;
};

/** First-run setup: stores the level and flips the onboarded flag. */
export function useCompleteOnboarding() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: OnboardingInput) =>
      apiFetch<StudentProfile>("/me/onboarding/", { method: "POST", body: input }),
    onSuccess: (profile) => {
      queryClient.setQueryData(queryKeys.studentProfile, profile);
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboard });
      queryClient.invalidateQueries({ queryKey: queryKeys.profile });
      queryClient.invalidateQueries({ queryKey: ["resources"] });
    },
  });
}
