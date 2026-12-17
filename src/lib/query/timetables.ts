"use client";

/** TanStack Query hooks for timetables, their configuration and personal grids. */
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { apiFetch } from "@/lib/api/client";
import type {
  Classroom,
  Paginated,
  TeachingAssignment,
  TeachingDay,
  Term,
  TimeSlot,
  TimetableChange,
  TimetableChangeInput,
  TimetableClassSchedule,
  TimetableClassSubject,
  TimetableDetail,
  TimetableEntry,
  TimetableEntryInput,
  TimetableOptions,
  TimetablePersonal,
  TimetablePreview,
  TimetableSummary,
  TimetableToday,
  TimetableUpcoming,
  TimetableValidation,
} from "@/lib/api/types";

import { queryKeys, toQueryString, type ListParams } from "./keys";

/** Every cache branch a timetable write can affect. */
const TIMETABLE_SCOPE = [
  ["timetable-options"],
  ["teaching-days"],
  ["timetable-terms"],
  ["time-slots"],
  ["classrooms"],
  ["class-subjects"],
  ["teaching-assignments"],
  ["timetables"],
  ["timetable"],
  ["timetable-preview"],
  ["timetable-validation"],
  ["timetable-versions"],
  ["timetable-changes"],
  ["my-timetable"],
  ["my-timetable-today"],
  ["my-timetable-upcoming"],
  ["class-schedule"],
] as const;

/** Invalidates every timetable query; call from any mutation's onSuccess. */
export function useInvalidateTimetables() {
  const queryClient = useQueryClient();
  return () =>
    Promise.all(TIMETABLE_SCOPE.map((queryKey) => queryClient.invalidateQueries({ queryKey })));
}

/* ------------------------------------------------------------------- reading */

export function useTimetableOptions() {
  return useQuery({
    queryKey: queryKeys.timetableOptions,
    queryFn: () => apiFetch<TimetableOptions>("/timetables/options/"),
    staleTime: 2 * 60_000,
  });
}

export function useTeachingDays() {
  return useQuery({
    queryKey: queryKeys.teachingDays,
    queryFn: () => apiFetch<TeachingDay[]>("/timetables/teaching-days/"),
    staleTime: 5 * 60_000,
  });
}

export function useTerms(params: ListParams = {}) {
  return useQuery({
    queryKey: queryKeys.terms(params),
    queryFn: () => apiFetch<Term[]>(`/timetables/terms/${toQueryString(params)}`),
  });
}

export function useTimeSlots(params: ListParams = {}) {
  return useQuery({
    queryKey: queryKeys.timeSlots(params),
    queryFn: () => apiFetch<TimeSlot[]>(`/timetables/time-slots/${toQueryString(params)}`),
  });
}

export function useClassrooms(params: ListParams = {}) {
  return useQuery({
    queryKey: queryKeys.classrooms(params),
    queryFn: () => apiFetch<Paginated<Classroom>>(`/timetables/classrooms/${toQueryString(params)}`),
  });
}

export function useClassSubjects(params: ListParams = {}) {
  return useQuery({
    queryKey: queryKeys.classSubjects(params),
    queryFn: () =>
      apiFetch<Paginated<TimetableClassSubject>>(
        `/timetables/class-subjects/${toQueryString(params)}`,
      ),
  });
}

export function useTeachingAssignments(params: ListParams = {}) {
  return useQuery({
    queryKey: queryKeys.teachingAssignments(params),
    queryFn: () =>
      apiFetch<Paginated<TeachingAssignment>>(
        `/timetables/teaching-assignments/${toQueryString(params)}`,
      ),
  });
}

export function useTimetables(params: ListParams = {}) {
  return useQuery({
    queryKey: queryKeys.timetables(params),
    queryFn: () => apiFetch<Paginated<TimetableSummary>>(`/timetables/${toQueryString(params)}`),
  });
}

export function useTimetable(id: string) {
  return useQuery({
    queryKey: queryKeys.timetable(id),
    queryFn: () => apiFetch<TimetableDetail>(`/timetables/${id}/`),
    enabled: Boolean(id),
  });
}

export function useTimetablePreview(id: string, enabled = true) {
  return useQuery({
    queryKey: queryKeys.timetablePreview(id),
    queryFn: () => apiFetch<TimetablePreview>(`/timetables/${id}/preview/`),
    enabled: Boolean(id) && enabled,
  });
}

export function useTimetableValidation(id: string, enabled = false) {
  return useQuery({
    queryKey: queryKeys.timetableValidation(id),
    queryFn: () => apiFetch<TimetableValidation>(`/timetables/${id}/validate/`),
    enabled: Boolean(id) && enabled,
  });
}

export function useTimetableVersions(id: string) {
  return useQuery({
    queryKey: queryKeys.timetableVersions(id),
    queryFn: () => apiFetch<TimetableSummary[]>(`/timetables/${id}/versions/`),
    enabled: Boolean(id),
  });
}

export function useTimetableChanges(id: string, params: ListParams = {}) {
  return useQuery({
    queryKey: queryKeys.timetableChanges(id, params),
    queryFn: () =>
      apiFetch<Paginated<TimetableChange>>(`/timetables/${id}/changes/${toQueryString(params)}`),
    enabled: Boolean(id),
  });
}

export function useMyTimetable() {
  return useQuery({
    queryKey: queryKeys.myTimetable,
    queryFn: () => apiFetch<TimetablePersonal>("/timetables/me/"),
  });
}

export function useMyTimetableToday() {
  return useQuery({
    queryKey: queryKeys.myTimetableToday,
    queryFn: () => apiFetch<TimetableToday>("/timetables/me/today/"),
    retry: false,
  });
}

export function useMyTimetableUpcoming() {
  return useQuery({
    queryKey: queryKeys.myTimetableUpcoming,
    queryFn: () => apiFetch<TimetableUpcoming>("/timetables/me/upcoming/"),
    retry: false,
  });
}

export function useClassSchedule(levelId: string, params: ListParams = {}) {
  return useQuery({
    queryKey: queryKeys.classSchedule(levelId, params),
    queryFn: () =>
      apiFetch<TimetableClassSchedule>(
        `/timetables/class/${levelId}/${toQueryString(params)}`,
      ),
    enabled: Boolean(levelId),
  });
}

/* ------------------------------------------------------------------- payloads */

export type TermInput = {
  name: string;
  start_date: string;
  end_date: string;
  is_current: boolean;
};

export type TimeSlotInput = {
  label: string;
  kind: "lesson" | "break" | "lunch";
  start_time: string;
  end_time: string;
  order: number;
  is_active: boolean;
};

export type ClassroomInput = {
  name: string;
  capacity: number | null;
  building: string;
  is_active: boolean;
};

export type ClassSubjectInput = {
  level: string;
  subject: string;
  weekly_periods: number;
  is_active: boolean;
};

export type TeachingAssignmentInput = {
  level: string;
  subject: string;
  teacher: string;
  is_active: boolean;
};

/**
 * Edits only send the fields the API accepts. The class-subject pair of an
 * offering identifies the row and is fixed once created.
 */
export type TermUpdateInput = TermInput;

export type ClassSubjectUpdateInput = Pick<ClassSubjectInput, "weekly_periods" | "is_active">;

export type TeachingAssignmentUpdateInput = Pick<
  TeachingAssignmentInput,
  "teacher" | "is_active"
>;

export type TimetableInput = {
  term: string;
  name: string;
  notes: string;
};

export type TimetableDetailsInput = {
  name: string;
  notes: string;
};

/** Move is a focused endpoint so the grid can drag a lesson without a full edit. */
export type TimetableEntryMoveInput = {
  day_of_week: number;
  time_slot: string;
  classroom?: string | null;
};

export type EntryCheckInput = Omit<TimetableEntryInput, "start_time" | "end_time">;

export type EntryCheckResult = TimetableValidation;

export type EntryVariables = { timetableId: string; data: TimetableEntryInput };
export type EntryUpdateVariables = {
  timetableId: string;
  entryId: string;
  data: Partial<TimetableEntryInput>;
};
export type EntryMoveVariables = {
  timetableId: string;
  entryId: string;
  data: TimetableEntryMoveInput;
};

/* --------------------------------------------------------------- teaching days */

export function useUpdateTeachingDay() {
  const invalidate = useInvalidateTimetables();
  return useMutation({
    mutationFn: (variables: { id: string; is_active: boolean; order?: number }) =>
      apiFetch<TeachingDay>(`/timetables/teaching-days/${variables.id}/update/`, {
        method: "PATCH",
        body: { is_active: variables.is_active, order: variables.order },
      }),
    onSuccess: () => invalidate(),
  });
}

/* --------------------------------------------------------------------- terms */

export function useCreateTerm() {
  const invalidate = useInvalidateTimetables();
  return useMutation({
    mutationFn: (data: TermInput) =>
      apiFetch<Term>("/timetables/terms/create/", { method: "POST", body: data }),
    onSuccess: () => invalidate(),
  });
}

export function useUpdateTerm() {
  const invalidate = useInvalidateTimetables();
  return useMutation({
    mutationFn: (variables: { id: string; data: TermUpdateInput }) =>
      apiFetch<Term>(`/timetables/terms/${variables.id}/update/`, {
        method: "PATCH",
        body: variables.data,
      }),
    onSuccess: () => invalidate(),
  });
}

export function useDeleteTerm() {
  const invalidate = useInvalidateTimetables();
  return useMutation({
    mutationFn: (id: string) =>
      apiFetch<null>(`/timetables/terms/${id}/delete/`, { method: "DELETE" }),
    onSuccess: () => invalidate(),
  });
}

/* ---------------------------------------------------------------- time slots */

export function useCreateTimeSlot() {
  const invalidate = useInvalidateTimetables();
  return useMutation({
    mutationFn: (data: TimeSlotInput) =>
      apiFetch<TimeSlot>("/timetables/time-slots/create/", {
        method: "POST",
        body: data,
      }),
    onSuccess: () => invalidate(),
  });
}

export function useUpdateTimeSlot() {
  const invalidate = useInvalidateTimetables();
  return useMutation({
    mutationFn: (variables: { id: string; data: TimeSlotInput }) =>
      apiFetch<TimeSlot>(`/timetables/time-slots/${variables.id}/update/`, {
        method: "PATCH",
        body: variables.data,
      }),
    onSuccess: () => invalidate(),
  });
}

export function useDeleteTimeSlot() {
  const invalidate = useInvalidateTimetables();
  return useMutation({
    mutationFn: (id: string) =>
      apiFetch<null>(`/timetables/time-slots/${id}/delete/`, { method: "DELETE" }),
    onSuccess: () => invalidate(),
  });
}

/* ---------------------------------------------------------------- classrooms */

export function useCreateClassroom() {
  const invalidate = useInvalidateTimetables();
  return useMutation({
    mutationFn: (data: ClassroomInput) =>
      apiFetch<Classroom>("/timetables/classrooms/create/", {
        method: "POST",
        body: data,
      }),
    onSuccess: () => invalidate(),
  });
}

export function useUpdateClassroom() {
  const invalidate = useInvalidateTimetables();
  return useMutation({
    mutationFn: (variables: { id: string; data: ClassroomInput }) =>
      apiFetch<Classroom>(`/timetables/classrooms/${variables.id}/update/`, {
        method: "PATCH",
        body: variables.data,
      }),
    onSuccess: () => invalidate(),
  });
}

export function useDeleteClassroom() {
  const invalidate = useInvalidateTimetables();
  return useMutation({
    mutationFn: (id: string) =>
      apiFetch<null>(`/timetables/classrooms/${id}/delete/`, { method: "DELETE" }),
    onSuccess: () => invalidate(),
  });
}

/* ------------------------------------------------------------- class subjects */

export function useCreateClassSubject() {
  const invalidate = useInvalidateTimetables();
  return useMutation({
    mutationFn: (data: ClassSubjectInput) =>
      apiFetch<TimetableClassSubject>("/timetables/class-subjects/create/", {
        method: "POST",
        body: data,
      }),
    onSuccess: () => invalidate(),
  });
}

export function useUpdateClassSubject() {
  const invalidate = useInvalidateTimetables();
  return useMutation({
    mutationFn: (variables: { id: string; data: ClassSubjectUpdateInput }) =>
      apiFetch<TimetableClassSubject>(`/timetables/class-subjects/${variables.id}/update/`, {
        method: "PATCH",
        body: variables.data,
      }),
    onSuccess: () => invalidate(),
  });
}

export function useDeleteClassSubject() {
  const invalidate = useInvalidateTimetables();
  return useMutation({
    mutationFn: (id: string) =>
      apiFetch<null>(`/timetables/class-subjects/${id}/delete/`, { method: "DELETE" }),
    onSuccess: () => invalidate(),
  });
}

/* -------------------------------------------------------- teaching assignments */

export function useCreateTeachingAssignment() {
  const invalidate = useInvalidateTimetables();
  return useMutation({
    mutationFn: (data: TeachingAssignmentInput) =>
      apiFetch<TeachingAssignment>("/timetables/teaching-assignments/create/", {
        method: "POST",
        body: data,
      }),
    onSuccess: () => invalidate(),
  });
}

export function useUpdateTeachingAssignment() {
  const invalidate = useInvalidateTimetables();
  return useMutation({
    mutationFn: (variables: { id: string; data: TeachingAssignmentUpdateInput }) =>
      apiFetch<TeachingAssignment>(`/timetables/teaching-assignments/${variables.id}/update/`, {
        method: "PATCH",
        body: variables.data,
      }),
    onSuccess: () => invalidate(),
  });
}

export function useDeleteTeachingAssignment() {
  const invalidate = useInvalidateTimetables();
  return useMutation({
    mutationFn: (id: string) =>
      apiFetch<null>(`/timetables/teaching-assignments/${id}/delete/`, { method: "DELETE" }),
    onSuccess: () => invalidate(),
  });
}

/* ----------------------------------------------------------------- timetables */

export function useCreateTimetable() {
  const invalidate = useInvalidateTimetables();
  return useMutation({
    mutationFn: (data: TimetableInput) =>
      apiFetch<TimetableDetail>("/timetables/create/", {
        method: "POST",
        body: data,
      }),
    onSuccess: () => invalidate(),
  });
}

export function useUpdateTimetable() {
  const invalidate = useInvalidateTimetables();
  return useMutation({
    mutationFn: (variables: { id: string; data: TimetableDetailsInput }) =>
      apiFetch<TimetableDetail>(`/timetables/${variables.id}/update/`, {
        method: "PATCH",
        body: variables.data,
      }),
    onSuccess: () => invalidate(),
  });
}

export function useDeleteTimetable() {
  const invalidate = useInvalidateTimetables();
  return useMutation({
    mutationFn: (id: string) =>
      apiFetch<null>(`/timetables/${id}/delete/`, { method: "DELETE" }),
    onSuccess: () => invalidate(),
  });
}

export function usePublishTimetable() {
  const invalidate = useInvalidateTimetables();
  return useMutation({
    mutationFn: (id: string) =>
      apiFetch<TimetableDetail>(`/timetables/${id}/publish/`, { method: "POST" }),
    onSuccess: () => invalidate(),
  });
}

export function useArchiveTimetable() {
  const invalidate = useInvalidateTimetables();
  return useMutation({
    mutationFn: (id: string) =>
      apiFetch<TimetableDetail>(`/timetables/${id}/archive/`, { method: "POST" }),
    onSuccess: () => invalidate(),
  });
}

export function useCloneTimetable() {
  const invalidate = useInvalidateTimetables();
  return useMutation({
    mutationFn: (id: string) =>
      apiFetch<TimetableDetail>(`/timetables/${id}/draft/`, { method: "POST" }),
    onSuccess: () => invalidate(),
  });
}

/* ------------------------------------------------------------ timetable entries */

export function useCheckEntry(timetableId: string) {
  return useMutation({
    mutationFn: (data: EntryCheckInput) =>
      apiFetch<EntryCheckResult>(`/timetables/${timetableId}/entries/check/`, {
        method: "POST",
        body: data,
      }),
  });
}

export function useCreateEntry() {
  const invalidate = useInvalidateTimetables();
  return useMutation({
    mutationFn: (variables: EntryVariables) =>
      apiFetch<TimetableEntry>(`/timetables/${variables.timetableId}/entries/create/`, {
        method: "POST",
        body: variables.data,
      }),
    onSuccess: () => invalidate(),
  });
}

export function useUpdateEntry() {
  const invalidate = useInvalidateTimetables();
  return useMutation({
    mutationFn: (variables: EntryUpdateVariables) =>
      apiFetch<TimetableEntry>(
        `/timetables/${variables.timetableId}/entries/${variables.entryId}/update/`,
        { method: "PATCH", body: variables.data },
      ),
    onSuccess: () => invalidate(),
  });
}

export function useMoveEntry() {
  const invalidate = useInvalidateTimetables();
  return useMutation({
    mutationFn: (variables: EntryMoveVariables) =>
      apiFetch<TimetableEntry>(
        `/timetables/${variables.timetableId}/entries/${variables.entryId}/move/`,
        { method: "POST", body: variables.data },
      ),
    onSuccess: () => invalidate(),
  });
}

export function useDeleteEntry() {
  const invalidate = useInvalidateTimetables();
  return useMutation({
    mutationFn: (variables: { timetableId: string; entryId: string }) =>
      apiFetch<null>(
        `/timetables/${variables.timetableId}/entries/${variables.entryId}/delete/`,
        { method: "DELETE" },
      ),
    onSuccess: () => invalidate(),
  });
}

/* ----------------------------------------------------------- timetable changes */

export function useCreateChange() {
  const invalidate = useInvalidateTimetables();
  return useMutation({
    mutationFn: (variables: { timetableId: string; data: TimetableChangeInput }) =>
      apiFetch<TimetableChange>(`/timetables/${variables.timetableId}/changes/create/`, {
        method: "POST",
        body: variables.data,
      }),
    onSuccess: () => invalidate(),
  });
}

export function useDeleteChange() {
  const invalidate = useInvalidateTimetables();
  return useMutation({
    mutationFn: (variables: { timetableId: string; changeId: string }) =>
      apiFetch<null>(
        `/timetables/${variables.timetableId}/changes/${variables.changeId}/delete/`,
        { method: "DELETE" },
      ),
    onSuccess: () => invalidate(),
  });
}
