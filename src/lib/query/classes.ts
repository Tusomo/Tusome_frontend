"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { apiFetch } from "@/lib/api/client";
import type {
  AdminClassComment,
  AttendanceResult,
  ClassComment,
  ClassCommentCounts,
  ClassCommentList,
  ClassCommentStatus,
  ClassDetail,
  ClassMaterial,
  ClassMaterialList,
  ClassMeeting,
  ClassMeetingState,
  ClassRecording,
  ClassRoster,
  ClassSummary,
  EnrollmentStatus,
  JoinSessionGrant,
  MeetingAttendanceList,
  MeetingAttendanceRow,
  MeetingAttendanceStatus,
  MeetingAttendanceSyncResult,
  MyCommentsOverview,
  Paginated,
  ZoomAuthorization,
  ZoomStatus,
} from "@/lib/api/types";

import { queryKeys, toQueryString, type ListParams } from "./keys";

/* ------------------------------------------------------------------ reads */

export function useClasses(params: ListParams = {}) {
  return useQuery({
    queryKey: queryKeys.classes(params),
    queryFn: () => apiFetch<Paginated<ClassSummary>>(`/classes/${toQueryString(params)}`),
  });
}

export function useClass(id: string) {
  return useQuery({
    queryKey: queryKeys.onlineClass(id),
    queryFn: () => apiFetch<ClassDetail>(`/classes/${id}/`),
    enabled: Boolean(id),
  });
}

export function useClassRoster(id: string, enabled = true) {
  return useQuery({
    queryKey: queryKeys.classRoster(id),
    queryFn: () => apiFetch<ClassRoster>(`/classes/${id}/roster/`),
    enabled: Boolean(id) && enabled,
  });
}

export function useClassMaterials(id: string, enabled = true) {
  return useQuery({
    queryKey: queryKeys.classMaterials(id),
    queryFn: () => apiFetch<ClassMaterialList>(`/classes/${id}/materials/`),
    enabled: Boolean(id) && enabled,
  });
}

export function useClassComments(id: string, enabled = true) {
  return useQuery({
    queryKey: queryKeys.classComments(id),
    queryFn: () => apiFetch<ClassCommentList>(`/classes/${id}/comments/`),
    enabled: Boolean(id) && enabled,
  });
}

/**
 * The lesson recording.
 *
 * Fetched lazily (the dialog passes `enabled`) because most classes never have
 * one: the payload also explains *why* there is nothing to watch.
 */
export function useClassRecording(id: string, enabled = true) {
  return useQuery({
    queryKey: queryKeys.classRecording(id),
    queryFn: () => apiFetch<ClassRecording>(`/classes/${id}/recording/`),
    enabled: Boolean(id) && enabled,
  });
}

/** Pull the recording from Zoom when the webhook never reached the server. */
export function useSyncClassRecording() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      apiFetch<ClassRecording>(`/classes/${id}/recording/sync/`, { method: "POST" }),
    onSuccess: (_data, id) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.classRecording(id) });
    },
  });
}

/** The admin moderation queue: every note on the platform, newest first. */
export function useClassCommentsFeed(params: ListParams = {}) {
  return useQuery({
    queryKey: queryKeys.classCommentsFeed(params),
    queryFn: () =>
      apiFetch<Paginated<AdminClassComment>>(`/classes/comments/${toQueryString(params)}`),
  });
}

/** Visible and hidden totals for the queue header cards. */
export function useClassCommentSummary() {
  return useQuery({
    queryKey: queryKeys.classCommentSummary,
    queryFn: () => apiFetch<ClassCommentCounts>("/classes/comments/summary/"),
  });
}

/**
 * The caller's own feedback: the notes they wrote and the finished classes they
 * have not reviewed yet. Two bounded lists in one request, so the page never
 * fans out into one call per class.
 */
export function useMyComments() {
  return useQuery({
    queryKey: queryKeys.myComments,
    queryFn: () => apiFetch<MyCommentsOverview>("/classes/comments/mine/"),
  });
}

/* -------------------------------------------------------------- invalidation */

/** Invalidate everything a class mutation can change (roster, handouts, stats). */
export function useClassInvalidation() {
  const queryClient = useQueryClient();
  return () => {
    queryClient.invalidateQueries({ queryKey: ["classes"] });
    queryClient.invalidateQueries({ queryKey: ["online-class"] });
    queryClient.invalidateQueries({ queryKey: ["class-roster"] });
    queryClient.invalidateQueries({ queryKey: ["class-materials"] });
    queryClient.invalidateQueries({ queryKey: queryKeys.mySubscription });
    queryClient.invalidateQueries({ queryKey: queryKeys.dashboard });
    queryClient.invalidateQueries({ queryKey: queryKeys.notificationsUnread });
  };
}

/* ---------------------------------------------------------------- mutations */

export type ClassInput = {
  title: string;
  description: string;
  subject: string;
  topic?: string | null;
  /** Required class level (a `Level` id): every class belongs to one level group. */
  level: string;
  /** Managers may schedule on behalf of an approved tutor. */
  tutor?: string;
  starts_at: string;
  duration_minutes: number;
  capacity: number;
  requires_subscription: boolean;
  /** Record the lesson (needs cloud recording on the Zoom account). */
  recording_enabled?: boolean;
};

export function useCreateClass() {
  const invalidate = useClassInvalidation();
  return useMutation({
    mutationFn: (input: ClassInput) =>
      apiFetch<ClassDetail>("/classes/create/", { method: "POST", body: input }),
    onSuccess: invalidate,
  });
}

export function useUpdateClass() {
  const invalidate = useClassInvalidation();
  return useMutation({
    mutationFn: ({ id, ...input }: Partial<ClassInput> & { id: string }) =>
      apiFetch<ClassDetail>(`/classes/${id}/update/`, { method: "PATCH", body: input }),
    onSuccess: invalidate,
  });
}

export function useCancelClass() {
  const invalidate = useClassInvalidation();
  return useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) =>
      apiFetch<ClassDetail>(`/classes/${id}/cancel/`, { method: "POST", body: { reason } }),
    onSuccess: invalidate,
  });
}

/** Body shared by enrolment and joining when the class is for another level. */
export type LevelConfirmation = { confirmLevelMismatch?: boolean };

export function useEnrolInClass() {
  const invalidate = useClassInvalidation();
  return useMutation({
    mutationFn: ({ id, confirmLevelMismatch = false }: { id: string } & LevelConfirmation) =>
      apiFetch<ClassDetail>(`/classes/${id}/enroll/`, {
        method: "POST",
        body: { confirm_level_mismatch: confirmLevelMismatch },
      }),
    onSuccess: invalidate,
  });
}

export function useLeaveClass() {
  const invalidate = useClassInvalidation();
  return useMutation({
    mutationFn: (id: string) =>
      apiFetch<ClassDetail>(`/classes/${id}/leave/`, { method: "POST" }),
    onSuccess: invalidate,
  });
}

export function useJoinClass() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, confirmLevelMismatch = false }: { id: string } & LevelConfirmation) =>
      apiFetch<ClassMeeting>(`/classes/${id}/join/`, {
        method: "POST",
        body: { confirm_level_mismatch: confirmLevelMismatch },
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["classes"] });
      queryClient.invalidateQueries({ queryKey: ["online-class"] });
      queryClient.invalidateQueries({ queryKey: ["class-meeting-attendance"] });
    },
  });
}

/**
 * Trade the single-use join session for the in-page Zoom credential. Called by
 * the classroom page, the only place a student ever receives it.
 */
export function useAuthorizeJoinSession() {
  return useMutation({
    mutationFn: ({ sessionId, token }: { sessionId: string; token: string }) =>
      apiFetch<JoinSessionGrant>(`/classes/join-sessions/${sessionId}/authorize/`, {
        method: "POST",
        body: { token },
      }),
  });
}

/* ---------------------------------------------------------------- zoom hosts */

export function useZoomStatus(enabled = true) {
  return useQuery({
    queryKey: queryKeys.zoomStatus,
    queryFn: () => apiFetch<ZoomStatus>("/classes/zoom/status/"),
    enabled,
  });
}

/**
 * Start the Zoom consent flow. The optional tutor is remembered on the OAuth state
 * row, so the licence arrives already dedicated instead of sitting in the pool.
 */
export function useConnectZoomHost() {
  return useMutation({
    mutationFn: ({ label, tutorId }: { label: string; tutorId: string | null }) =>
      apiFetch<ZoomAuthorization>("/classes/zoom/connect/", {
        method: "POST",
        body: { label, tutor: tutorId },
      }),
  });
}

export function useDisconnectZoomHost() {
  const queryClient = useQueryClient();
  const invalidate = useClassInvalidation();
  return useMutation({
    mutationFn: (account: string) =>
      apiFetch<ZoomStatus["hosts"][number]>("/classes/zoom/disconnect/", {
        method: "POST",
        body: { account },
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.zoomStatus });
      invalidate();
    },
  });
}

/**
 * Bind a licensed host to one tutor, or pass `null` to return it to the shared
 * pool. The server refuses to move a host that still has upcoming classes booked.
 */
export function useAssignZoomHost() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ accountId, tutorId }: { accountId: string; tutorId: string | null }) =>
      apiFetch<ZoomStatus["hosts"][number]>(`/classes/zoom/hosts/${accountId}/assign/`, {
        method: "POST",
        body: { tutor: tutorId },
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.zoomStatus });
    },
  });
}

/**
 * Retire a licensed host for good. Disconnecting keeps the row (audit trail), but a
 * revoked host still occupies its tutor's single dedicated slot — this frees it.
 */
export function useDeleteZoomHost() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (accountId: string) =>
      apiFetch<null>(`/classes/zoom/hosts/${accountId}/delete/`, { method: "DELETE" }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.zoomStatus });
    },
  });
}

export function useCreateClassMeeting() {
  const invalidate = useClassInvalidation();
  return useMutation({
    mutationFn: (id: string) =>
      apiFetch<{ meeting: ClassMeetingState; join: ClassMeeting }>(
        `/classes/${id}/meeting/create/`,
        { method: "POST" },
      ),
    onSuccess: invalidate,
  });
}

export function useEndClassMeeting() {
  const invalidate = useClassInvalidation();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      apiFetch<ClassMeetingState>(`/classes/${id}/meeting/end/`, { method: "POST" }),
    onSuccess: () => {
      invalidate();
      queryClient.invalidateQueries({ queryKey: ["class-meeting-attendance"] });
    },
  });
}

export function useMeetingAttendance(id: string, enabled = true) {
  return useQuery({
    queryKey: queryKeys.classMeetingAttendance(id),
    queryFn: () => apiFetch<MeetingAttendanceList>(`/classes/${id}/meeting/attendance/`),
    enabled: Boolean(id) && enabled,
  });
}

export function useSyncMeetingAttendance() {
  const invalidate = useClassInvalidation();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      apiFetch<MeetingAttendanceSyncResult>(`/classes/${id}/meeting/attendance/sync/`, {
        method: "POST",
      }),
    onSuccess: (_data, id) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.classMeetingAttendance(id) });
      invalidate();
    },
  });
}

export function useAdjustMeetingAttendance() {
  const queryClient = useQueryClient();
  const invalidate = useClassInvalidation();
  return useMutation({
    mutationFn: ({
      id,
      studentId,
      status,
      note,
    }: {
      id: string;
      studentId: string;
      status: MeetingAttendanceStatus;
      note?: string;
    }) =>
      apiFetch<MeetingAttendanceRow>(`/classes/${id}/meeting/attendance/${studentId}/adjust/`, {
        method: "POST",
        body: { status, note: note ?? "" },
      }),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({
        queryKey: queryKeys.classMeetingAttendance(variables.id),
      });
      invalidate();
    },
  });
}

export type AttendanceRecord = {
  student: string;
  status: Extract<EnrollmentStatus, "attended" | "no_show">;
};

export function useMarkAttendance() {
  const invalidate = useClassInvalidation();
  return useMutation({
    mutationFn: ({ id, records }: { id: string; records: AttendanceRecord[] }) =>
      apiFetch<AttendanceResult>(`/classes/${id}/attendance/`, {
        method: "POST",
        body: { records },
      }),
    onSuccess: invalidate,
  });
}

export type ClassMaterialInput = {
  title: string;
  description?: string;
  externalUrl?: string;
  file?: File | null;
};

export function useAddClassMaterial() {
  const invalidate = useClassInvalidation();
  return useMutation({
    mutationFn: ({ id, ...input }: ClassMaterialInput & { id: string }) => {
      const body = new FormData();
      body.set("title", input.title);
      body.set("description", input.description ?? "");
      body.set("external_url", input.externalUrl ?? "");
      if (input.file) body.set("file", input.file);
      return apiFetch<ClassMaterial>(`/classes/${id}/materials/`, {
        method: "POST",
        body,
      });
    },
    onSuccess: invalidate,
  });
}

export function useDeleteClassMaterial() {
  const invalidate = useClassInvalidation();
  return useMutation({
    mutationFn: ({ id, materialId }: { id: string; materialId: string }) =>
      apiFetch<null>(`/classes/${id}/materials/${materialId}/delete/`, {
        method: "DELETE",
      }),
    onSuccess: invalidate,
  });
}

/* ------------------------------------------------------------ class feedback */

/**
 * A comment changes the class payload (`comments_count`), the per-class dialog and
 * the admin queue, so the whole `class-comments` prefix is refreshed together.
 */
function useClassCommentInvalidation() {
  const queryClient = useQueryClient();
  return (id: string) => {
    queryClient.invalidateQueries({ queryKey: ["class-comments"] });
    queryClient.invalidateQueries({ queryKey: queryKeys.classComments(id) });
    queryClient.invalidateQueries({ queryKey: ["classes"] });
    queryClient.invalidateQueries({ queryKey: queryKeys.onlineClass(id) });
  };
}

export function useSaveClassComment() {
  const invalidate = useClassCommentInvalidation();
  return useMutation({
    mutationFn: ({ id, body }: { id: string; body: string }) =>
      apiFetch<ClassComment>(`/classes/${id}/comments/`, {
        method: "POST",
        body: { body },
      }),
    onSuccess: (_data, variables) => invalidate(variables.id),
  });
}

export function useModerateClassComment() {
  const invalidate = useClassCommentInvalidation();
  return useMutation({
    mutationFn: ({
      id,
      commentId,
      status,
    }: {
      id: string;
      commentId: string;
      status: ClassCommentStatus;
    }) =>
      apiFetch<ClassComment>(`/classes/${id}/comments/${commentId}/moderate/`, {
        method: "POST",
        body: { status },
      }),
    onSuccess: (_data, variables) => invalidate(variables.id),
  });
}
