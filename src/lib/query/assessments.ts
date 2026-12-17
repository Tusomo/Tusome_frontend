"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { apiFetch } from "@/lib/api/client";
import type {
  AnswerKind,
  AssessmentAnalytics,
  AssessmentDetail,
  AssessmentFile,
  AssessmentKind,
  AssessmentSummary,
  AssessmentTarget,
  AttemptDetail,
  AttemptFile,
  AttemptSummary,
  MarkingCriterion,
  PastPaperDetail,
  PastPaperSummary,
  Paginated,
  QuestionDetail,
  QuestionDifficulty,
  QuestionKind,
  QuestionPart,
  QuestionStimulusFile,
  QuestionSummary,
  StudentAssessment,
  StudentAttempt,
} from "@/lib/api/types";

import { queryKeys, toQueryString, type ListParams } from "./keys";

/* ------------------------------------------------------------------ reads */

export function useQuestions(params: ListParams = {}) {
  return useQuery({
    queryKey: queryKeys.questions(params),
    queryFn: () => apiFetch<Paginated<QuestionSummary>>(`/questions/${toQueryString(params)}`),
  });
}

export function useQuestion(id: string) {
  return useQuery({
    queryKey: queryKeys.question(id),
    queryFn: () => apiFetch<QuestionDetail>(`/questions/${id}/`),
    enabled: Boolean(id),
  });
}

export function useAssessments(params: ListParams = {}) {
  return useQuery({
    queryKey: queryKeys.assessments(params),
    queryFn: () => apiFetch<Paginated<AssessmentSummary>>(`/assessments/${toQueryString(params)}`),
  });
}

export function useAssessment(id: string) {
  return useQuery({
    queryKey: queryKeys.assessment(id),
    queryFn: () => apiFetch<AssessmentDetail | StudentAssessment>(`/assessments/${id}/`),
    enabled: Boolean(id),
  });
}

export function useAssessmentAnalytics(id: string, enabled = true) {
  return useQuery({
    queryKey: queryKeys.assessmentAnalytics(id),
    queryFn: () => apiFetch<AssessmentAnalytics>(`/assessments/${id}/analytics/`),
    enabled: Boolean(id) && enabled,
  });
}

export function useAssessmentSubmissions(id: string, params: ListParams = {}, enabled = true) {
  return useQuery({
    queryKey: queryKeys.assessmentSubmissions(id, params),
    queryFn: () =>
      apiFetch<Paginated<AttemptSummary>>(
        `/assessments/${id}/submissions/${toQueryString(params)}`,
      ),
    enabled: Boolean(id) && enabled,
  });
}

export function useAttempts(params: ListParams = {}) {
  return useQuery({
    queryKey: queryKeys.attempts(params),
    queryFn: () => apiFetch<Paginated<AttemptSummary>>(`/attempts/${toQueryString(params)}`),
  });
}

export function useAttempt(id: string) {
  return useQuery({
    queryKey: queryKeys.attempt(id),
    queryFn: () => apiFetch<AttemptDetail | StudentAttempt>(`/attempts/${id}/`),
    enabled: Boolean(id),
  });
}

export function useResults(params: ListParams = {}) {
  return useQuery({
    queryKey: queryKeys.results(params),
    queryFn: () => apiFetch<Paginated<AttemptSummary>>(`/results/${toQueryString(params)}`),
  });
}

/** The student's released result for one assessment (404 until released). */
export function useResult(assessmentId: string) {
  return useQuery({
    queryKey: queryKeys.result(assessmentId),
    queryFn: () => apiFetch<StudentAttempt>(`/assessments/${assessmentId}/result/`),
    enabled: Boolean(assessmentId),
    retry: false,
  });
}

export function usePastPapers(params: ListParams = {}) {
  return useQuery({
    queryKey: queryKeys.pastPapers(params),
    queryFn: () => apiFetch<Paginated<PastPaperSummary>>(`/past-papers/${toQueryString(params)}`),
  });
}

export function usePastPaper(id: string) {
  return useQuery({
    queryKey: queryKeys.pastPaper(id),
    queryFn: () => apiFetch<PastPaperDetail>(`/past-papers/${id}/`),
    enabled: Boolean(id),
  });
}

/* -------------------------------------------------------------- invalidation */

function useAssessmentInvalidation() {
  const queryClient = useQueryClient();
  return () => {
    queryClient.invalidateQueries({ queryKey: ["assessments"] });
    queryClient.invalidateQueries({ queryKey: ["assessment"] });
    queryClient.invalidateQueries({ queryKey: ["assessment-analytics"] });
    queryClient.invalidateQueries({ queryKey: ["assessment-submissions"] });
    queryClient.invalidateQueries({ queryKey: ["attempts"] });
    queryClient.invalidateQueries({ queryKey: ["attempt"] });
    queryClient.invalidateQueries({ queryKey: ["results"] });
    queryClient.invalidateQueries({ queryKey: ["result"] });
    queryClient.invalidateQueries({ queryKey: ["questions"] });
    queryClient.invalidateQueries({ queryKey: ["question"] });
    queryClient.invalidateQueries({ queryKey: queryKeys.dashboard });
    queryClient.invalidateQueries({ queryKey: queryKeys.notificationsUnread });
  };
}

/**
 * Refreshes the past-paper catalogue after a write.
 *
 * Exported because a direct upload attaches the document while completing the
 * session, so the screen invalidates instead of running a mutation hook.
 */
export function usePastPaperInvalidation() {
  const queryClient = useQueryClient();
  return () => {
    queryClient.invalidateQueries({ queryKey: ["past-papers"] });
    queryClient.invalidateQueries({ queryKey: ["past-paper"] });
  };
}

/* ---------------------------------------------------------------- questions */

export type QuestionChoiceInput = { text: string; is_correct: boolean };

export type QuestionInput = {
  text: string;
  subject: string;
  topic?: string | null;
  kind: QuestionKind;
  difficulty: QuestionDifficulty;
  default_marks: number;
  answer_key?: string;
  explanation?: string;
  choices?: QuestionChoiceInput[];
  is_active?: boolean;
};

export function useCreateQuestion() {
  const invalidate = useAssessmentInvalidation();
  return useMutation({
    mutationFn: (input: QuestionInput) =>
      apiFetch<QuestionDetail>("/questions/create/", { method: "POST", body: input }),
    onSuccess: invalidate,
  });
}

export function useUpdateQuestion() {
  const invalidate = useAssessmentInvalidation();
  return useMutation({
    mutationFn: ({ id, ...input }: Partial<QuestionInput> & { id: string }) =>
      apiFetch<QuestionDetail>(`/questions/${id}/update/`, { method: "PATCH", body: input }),
    onSuccess: invalidate,
  });
}

export function useDeleteQuestion() {
  const invalidate = useAssessmentInvalidation();
  return useMutation({
    mutationFn: (id: string) =>
      apiFetch<null>(`/questions/${id}/delete/`, { method: "DELETE" }),
    onSuccess: invalidate,
  });
}

/* --------------------------------------------- scenario parts & rubric */

export type QuestionPartInput = {
  label: string;
  prompt: string;
  answer_kind?: AnswerKind;
  marks: number;
  order?: number;
  expected_answer?: string;
};

export type MarkingCriterionInput = {
  label: string;
  max_marks: number;
  part?: string | null;
  description?: string;
  guidance?: string;
  order?: number;
};

export function useCreateQuestionPart(questionId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: QuestionPartInput) =>
      apiFetch<QuestionPart>(`/questions/${questionId}/parts/`, {
        method: "POST",
        body: input,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.questionParts(questionId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.question(questionId) });
      queryClient.invalidateQueries({ queryKey: ["questions"] });
    },
  });
}

export function useUpdateQuestionPart(questionId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ partId, ...input }: Partial<QuestionPartInput> & { partId: string }) =>
      apiFetch<QuestionPart>(`/questions/${questionId}/parts/${partId}/`, {
        method: "PATCH",
        body: input,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.questionParts(questionId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.question(questionId) });
      queryClient.invalidateQueries({ queryKey: ["questions"] });
    },
  });
}

export function useDeleteQuestionPart(questionId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (partId: string) =>
      apiFetch<null>(`/questions/${questionId}/parts/${partId}/delete/`, {
        method: "DELETE",
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.questionParts(questionId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.questionCriteria(questionId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.question(questionId) });
    },
  });
}

export function useCreateMarkingCriterion(questionId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: MarkingCriterionInput) =>
      apiFetch<MarkingCriterion>(`/questions/${questionId}/criteria/`, {
        method: "POST",
        body: input,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.questionCriteria(questionId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.question(questionId) });
      queryClient.invalidateQueries({ queryKey: ["questions"] });
    },
  });
}

export function useUpdateMarkingCriterion(questionId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      criterionId,
      ...input
    }: Partial<MarkingCriterionInput> & { criterionId: string }) =>
      apiFetch<MarkingCriterion>(`/questions/${questionId}/criteria/${criterionId}/`, {
        method: "PATCH",
        body: input,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.questionCriteria(questionId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.question(questionId) });
    },
  });
}

export function useDeleteMarkingCriterion(questionId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (criterionId: string) =>
      apiFetch<null>(`/questions/${questionId}/criteria/${criterionId}/delete/`, {
        method: "DELETE",
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.questionCriteria(questionId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.question(questionId) });
    },
  });
}

export type QuestionFileInput = {
  file: File;
  kind: "stimulus" | "diagram";
  title?: string;
  description?: string;
  part?: string | null;
};

/** Proxied attach; the direct engine finalises the same record server-side. */
export function useAddQuestionFile(questionId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ file, kind, title, description, part }: QuestionFileInput) => {
      const body = new FormData();
      body.set("file", file);
      body.set("kind", kind);
      body.set("title", title ?? "");
      body.set("description", description ?? "");
      if (part) body.set("part", part);
      return apiFetch<QuestionStimulusFile>(`/questions/${questionId}/files/`, {
        method: "POST",
        body,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.question(questionId) });
      queryClient.invalidateQueries({ queryKey: ["questions"] });
    },
  });
}

export function useDeleteQuestionFile(questionId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (fileId: string) =>
      apiFetch<null>(`/questions/${questionId}/files/${fileId}/delete/`, {
        method: "DELETE",
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.question(questionId) });
      queryClient.invalidateQueries({ queryKey: ["questions"] });
    },
  });
}

/* ------------------------------------------------ assessment versions */

export function useDuplicateAssessment() {
  const invalidate = useAssessmentInvalidation();
  return useMutation({
    mutationFn: ({ assessmentId, title }: { assessmentId: string; title?: string }) =>
      apiFetch<AssessmentDetail>(`/assessments/${assessmentId}/duplicate/`, {
        method: "POST",
        body: { title: title ?? "" },
      }),
    onSuccess: invalidate,
  });
}

/* -------------------------------------------------------------- assessments */

export type AssessmentInput = {
  title: string;
  instructions?: string;
  kind: AssessmentKind;
  subject: string;
  topic?: string | null;
  academic_level?: string;
  opens_at: string;
  closes_at: string;
  duration_minutes?: number | null;
  pass_mark: number;
  max_attempts: number;
  shuffle_questions?: boolean;
  show_results_immediately?: boolean;
  requires_subscription?: boolean;
  allow_text_submission?: boolean;
  allow_file_submission?: boolean;
  allow_image_submission?: boolean;
  questions?: { question: string; marks?: number; order?: number }[];
};

export function useCreateAssessment() {
  const invalidate = useAssessmentInvalidation();
  return useMutation({
    mutationFn: (input: AssessmentInput) =>
      apiFetch<AssessmentDetail>("/assessments/create/", { method: "POST", body: input }),
    onSuccess: invalidate,
  });
}

export function useUpdateAssessment() {
  const invalidate = useAssessmentInvalidation();
  return useMutation({
    mutationFn: ({ id, ...input }: Partial<AssessmentInput> & { id: string }) =>
      apiFetch<AssessmentDetail>(`/assessments/${id}/update/`, { method: "PATCH", body: input }),
    onSuccess: invalidate,
  });
}

export function useAssessmentAction(
  action: "publish" | "close" | "archive" | "publish-results" | "delete",
) {
  const invalidate = useAssessmentInvalidation();
  return useMutation({
    mutationFn: (id: string) =>
      action === "delete"
        ? apiFetch<null>(`/assessments/${id}/delete/`, { method: "DELETE" })
        : apiFetch<AssessmentDetail>(`/assessments/${id}/${action}/`, { method: "POST" }),
    onSuccess: invalidate,
  });
}


export function useAttachQuestion() {
  const invalidate = useAssessmentInvalidation();
  return useMutation({
    mutationFn: ({
      assessmentId,
      ...input
    }: {
      assessmentId: string;
      question: string;
      marks?: number;
    }) =>
      apiFetch<AssessmentDetail>(`/assessments/${assessmentId}/questions/`, {
        method: "POST",
        body: input,
      }),
    onSuccess: invalidate,
  });
}

export function useRemoveQuestion() {
  const invalidate = useAssessmentInvalidation();
  return useMutation({
    mutationFn: ({ assessmentId, questionId }: { assessmentId: string; questionId: string }) =>
      apiFetch<AssessmentDetail>(
        `/assessments/${assessmentId}/questions/${questionId}/delete/`,
        { method: "DELETE" },
      ),
    onSuccess: invalidate,
  });
}

export function useAddTarget() {
  const invalidate = useAssessmentInvalidation();
  return useMutation({
    mutationFn: ({
      assessmentId,
      ...input
    }: {
      assessmentId: string;
      student?: string;
      academic_level?: string;
      online_class?: string;
      due_at?: string | null;
    }) =>
      apiFetch<AssessmentTarget>(`/assessments/${assessmentId}/targets/`, {
        method: "POST",
        body: input,
      }),
    onSuccess: invalidate,
  });
}

export function useRemoveTarget() {
  const invalidate = useAssessmentInvalidation();
  return useMutation({
    mutationFn: ({ assessmentId, targetId }: { assessmentId: string; targetId: string }) =>
      apiFetch<null>(`/assessments/${assessmentId}/targets/${targetId}/delete/`, {
        method: "DELETE",
      }),
    onSuccess: invalidate,
  });
}

export function useUploadAssessmentFile() {
  const invalidate = useAssessmentInvalidation();
  return useMutation({
    mutationFn: ({
      assessmentId,
      title,
      description,
      kind,
      file,
    }: {
      assessmentId: string;
      title: string;
      description?: string;
      kind: "brief" | "attachment";
      file: File;
    }) => {
      const body = new FormData();
      body.set("title", title);
      body.set("description", description ?? "");
      body.set("kind", kind);
      body.set("file", file);
      return apiFetch<AssessmentFile>(`/assessments/${assessmentId}/files/`, {
        method: "POST",
        body,
      });
    },
    onSuccess: invalidate,
  });
}

export function useDeleteAssessmentFile() {
  const invalidate = useAssessmentInvalidation();
  return useMutation({
    mutationFn: ({ assessmentId, fileId }: { assessmentId: string; fileId: string }) =>
      apiFetch<null>(`/assessments/${assessmentId}/files/${fileId}/delete/`, {
        method: "DELETE",
      }),
    onSuccess: invalidate,
  });
}


/* ------------------------------------------------------------- student sitting */

export function useStartAttempt() {
  const invalidate = useAssessmentInvalidation();
  return useMutation({
    mutationFn: (assessmentId: string) =>
      apiFetch<StudentAttempt>(`/assessments/${assessmentId}/start/`, { method: "POST" }),
    onSuccess: invalidate,
  });
}

export type AnswerSaveRow = {
  question: string;
  choices?: string[];
  text_answer?: string;
};

export function useSaveAnswers() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ attemptId, answers }: { attemptId: string; answers: AnswerSaveRow[] }) =>
      apiFetch<StudentAttempt>(`/attempts/${attemptId}/answers/`, {
        method: "PATCH",
        body: { answers },
      }),
    onSuccess: (data) => {
      queryClient.setQueryData(queryKeys.attempt(data.id), data);
    },
  });
}

export function useSubmitAttempt() {
  const invalidate = useAssessmentInvalidation();
  return useMutation({
    mutationFn: (attemptId: string) =>
      apiFetch<StudentAttempt>(`/attempts/${attemptId}/submit/`, { method: "POST" }),
    onSuccess: invalidate,
  });
}

export function useUploadAttemptFile() {
  const invalidate = useAssessmentInvalidation();
  return useMutation({
    mutationFn: ({
      attemptId,
      file,
      caption,
    }: {
      attemptId: string;
      file: File;
      caption?: string;
    }) => {
      const body = new FormData();
      body.set("file", file);
      body.set("kind", "answer_page");
      if (caption) body.set("caption", caption);
      return apiFetch<AttemptFile>(`/attempts/${attemptId}/files/`, { method: "POST", body });
    },
    onSuccess: invalidate,
  });
}

export function useReorderAttemptFiles() {
  const invalidate = useAssessmentInvalidation();
  return useMutation({
    mutationFn: ({ attemptId, files }: { attemptId: string; files: string[] }) =>
      apiFetch<AttemptFile[]>(`/attempts/${attemptId}/files/reorder/`, {
        method: "PATCH",
        body: { files },
      }),
    onSuccess: invalidate,
  });
}

export function useDeleteAttemptFile() {
  const invalidate = useAssessmentInvalidation();
  return useMutation({
    mutationFn: ({ attemptId, fileId }: { attemptId: string; fileId: string }) =>
      apiFetch<null>(`/attempts/${attemptId}/files/${fileId}/delete/`, { method: "DELETE" }),
    onSuccess: invalidate,
  });
}

/* -------------------------------------------------------------------- marking */

export type GradeRow = { question: string; awarded_marks: number; feedback?: string };

export function useGradeAttempt() {
  const invalidate = useAssessmentInvalidation();
  return useMutation({
    mutationFn: ({
      attemptId,
      answers,
      feedback,
    }: {
      attemptId: string;
      answers: GradeRow[];
      feedback?: string;
    }) =>
      apiFetch<AttemptDetail>(`/attempts/${attemptId}/grade/`, {
        method: "POST",
        body: { answers, feedback: feedback ?? "" },
      }),
    onSuccess: invalidate,
  });
}

export function useReturnAttempt() {
  const invalidate = useAssessmentInvalidation();
  return useMutation({
    mutationFn: ({ attemptId, feedback }: { attemptId: string; feedback?: string }) =>
      apiFetch<AttemptDetail>(`/attempts/${attemptId}/return/`, {
        method: "POST",
        body: { feedback: feedback ?? "" },
      }),
    onSuccess: invalidate,
  });
}

/* ---------------------------------------------------------------- past papers */

export type PastPaperInput = {
  subject: string;
  topic?: string | null;
  exam_title: string;
  year: number;
  paper_label?: string;
  description?: string;
  instructions?: string;
};

export function useCreatePastPaper() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: PastPaperInput) =>
      apiFetch<PastPaperDetail>("/past-papers/create/", { method: "POST", body: input }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["past-papers"] }),
  });
}

export function useUpdatePastPaper() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...input }: Partial<PastPaperInput> & { id: string }) =>
      apiFetch<PastPaperDetail>(`/past-papers/${id}/update/`, { method: "PATCH", body: input }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["past-papers"] });
      queryClient.invalidateQueries({ queryKey: ["past-paper"] });
    },
  });
}

export function usePastPaperAction(action: "publish" | "delete") {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      action === "delete"
        ? apiFetch<null>(`/past-papers/${id}/delete/`, { method: "DELETE" })
        : apiFetch<PastPaperDetail>(`/past-papers/${id}/${action}/`, { method: "POST" }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["past-papers"] });
      queryClient.invalidateQueries({ queryKey: ["past-paper"] });
    },
  });
}

export function useUploadPastPaperFile() {
  const invalidate = usePastPaperInvalidation();
  return useMutation({
    mutationFn: ({ paperId, file }: { paperId: string; file: File }) => {
      const body = new FormData();
      body.set("file", file);
      body.set("is_primary", "true");
      return apiFetch<{ id: string }>(`/past-papers/${paperId}/files/`, {
        method: "POST",
        body,
      });
    },
    onSuccess: invalidate,
  });
}

export function useCreatePracticeFromPaper() {
  const invalidate = useAssessmentInvalidation();
  return useMutation({
    mutationFn: ({
      paperId,
      ...input
    }: {
      paperId: string;
      questions: { question: string; marks?: number }[];
      duration_minutes?: number | null;
    }) =>
      apiFetch<AssessmentDetail>(`/past-papers/${paperId}/practice/`, {
        method: "POST",
        body: input,
      }),
    onSuccess: invalidate,
  });
}

