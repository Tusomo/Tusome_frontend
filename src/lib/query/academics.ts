"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { apiFetch } from "@/lib/api/client";
import type {
  Level,
  Paginated,
  Subject,
  SubjectOption,
  Topic,
  TutorSubjectAssignment,
} from "@/lib/api/types";

import { queryKeys, toQueryString, type ListParams } from "./keys";

/* ------------------------------------------------------------------ reads */

export function useSubjects(params: ListParams = {}) {
  return useQuery({
    queryKey: queryKeys.subjects(params),
    queryFn: () => apiFetch<Paginated<Subject>>(`/subjects/${toQueryString(params)}`),
  });
}

export function useSubjectOptions() {
  return useQuery({
    queryKey: queryKeys.subjectOptions,
    queryFn: () => apiFetch<SubjectOption[]>("/subjects/options/"),
    staleTime: 5 * 60_000,
  });
}

export function useLevels(params: ListParams = {}) {
  return useQuery({
    queryKey: queryKeys.levels(params),
    queryFn: () =>
      apiFetch<Level[]>(`/levels/${toQueryString({ is_active: true, ...params })}`),
    // Levels change rarely and are needed by every form, so keep them warm.
    staleTime: 5 * 60_000,
  });
}

export function useTopics(params: ListParams = {}) {
  return useQuery({
    queryKey: queryKeys.topics(params),
    queryFn: () => apiFetch<Paginated<Topic>>(`/topics/${toQueryString(params)}`),
  });
}

export function useAssignments(params: ListParams = {}) {
  return useQuery({
    queryKey: queryKeys.assignments(params),
    queryFn: () =>
      apiFetch<TutorSubjectAssignment[]>(`/tutor-subjects/${toQueryString(params)}`),
  });
}

/* -------------------------------------------------------------- mutations */

function useAcademicsInvalidation() {
  const queryClient = useQueryClient();
  return () => {
    queryClient.invalidateQueries({ queryKey: ["subjects"] });
    queryClient.invalidateQueries({ queryKey: queryKeys.subjectOptions });
    queryClient.invalidateQueries({ queryKey: ["levels"] });
    queryClient.invalidateQueries({ queryKey: ["topics"] });
    queryClient.invalidateQueries({ queryKey: ["assignments"] });
    queryClient.invalidateQueries({ queryKey: queryKeys.dashboard });
    queryClient.invalidateQueries({ queryKey: ["activity"] });
  };
}

export type SubjectInput = {
  name: string;
  code: string;
  description?: string;
  is_active?: boolean;
  order?: number;
};

export function useCreateSubject() {
  const invalidate = useAcademicsInvalidation();

  return useMutation({
    mutationFn: (input: SubjectInput) =>
      apiFetch<Subject>("/subjects/create/", { method: "POST", body: input }),
    onSuccess: invalidate,
  });
}

export function useUpdateSubject() {
  const invalidate = useAcademicsInvalidation();

  return useMutation({
    mutationFn: ({ id, ...input }: Partial<SubjectInput> & { id: string }) =>
      apiFetch<Subject>(`/subjects/${id}/update/`, { method: "PATCH", body: input }),
    onSuccess: invalidate,
  });
}

export function useDeleteSubject() {
  const invalidate = useAcademicsInvalidation();

  return useMutation({
    mutationFn: (id: string) =>
      apiFetch<null>(`/subjects/${id}/delete/`, { method: "DELETE" }),
    onSuccess: invalidate,
  });
}

export type TopicInput = {
  subject: string;
  title: string;
  description?: string;
  is_active?: boolean;
  order?: number;
};

export function useCreateTopic() {
  const invalidate = useAcademicsInvalidation();

  return useMutation({
    mutationFn: (input: TopicInput) =>
      apiFetch<Topic>("/topics/create/", { method: "POST", body: input }),
    onSuccess: invalidate,
  });
}

/** Rename or re-order a topic the caller authored (or any topic, as an admin). */
export function useUpdateTopic() {
  const invalidate = useAcademicsInvalidation();

  return useMutation({
    mutationFn: ({ id, ...input }: Partial<Omit<TopicInput, "subject">> & { id: string }) =>
      apiFetch<Topic>(`/topics/${id}/update/`, { method: "PATCH", body: input }),
    onSuccess: invalidate,
  });
}

export function useDeleteTopic() {
  const invalidate = useAcademicsInvalidation();

  return useMutation({
    mutationFn: (id: string) =>
      apiFetch<null>(`/topics/${id}/delete/`, { method: "DELETE" }),
    onSuccess: invalidate,
  });
}

export function useAssignTutor() {
  const invalidate = useAcademicsInvalidation();

  return useMutation({
    mutationFn: (input: { tutor: string; subject: string }) =>
      apiFetch<TutorSubjectAssignment>("/tutor-subjects/create/", {
        method: "POST",
        body: input,
      }),
    onSuccess: invalidate,
  });
}

export type LevelInput = {
  name: string;
  slug?: string;
  description?: string;
  is_active?: boolean;
  order?: number;
};

export type LevelUpdateInput = {
  name?: string;
  description?: string;
  is_active?: boolean;
  order?: number;
};

export function useCreateLevel() {
  const invalidate = useAcademicsInvalidation();

  return useMutation({
    mutationFn: (input: LevelInput) =>
      apiFetch<Level>("/levels/create/", { method: "POST", body: input }),
    onSuccess: invalidate,
  });
}

export function useUpdateLevel() {
  const invalidate = useAcademicsInvalidation();

  return useMutation({
    mutationFn: ({ id, ...input }: Partial<LevelUpdateInput> & { id: string }) =>
      apiFetch<Level>(`/levels/${id}/update/`, { method: "PATCH", body: input }),
    onSuccess: invalidate,
  });
}

export function useDeleteLevel() {
  const invalidate = useAcademicsInvalidation();

  return useMutation({
    mutationFn: (id: string) => apiFetch<null>(`/levels/${id}/delete/`, { method: "DELETE" }),
    onSuccess: invalidate,
  });
}

export function useRemoveAssignment() {
  const invalidate = useAcademicsInvalidation();

  return useMutation({
    mutationFn: (id: string) =>
      apiFetch<null>(`/tutor-subjects/${id}/delete/`, { method: "DELETE" }),
    onSuccess: invalidate,
  });
}
