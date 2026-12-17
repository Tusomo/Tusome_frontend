/** Zod schemas for authoring questions, assessments and past papers. */
import { z } from "zod";

export const QUESTION_KINDS = [
  { value: "multiple_choice", label: "Multiple choice" },
  { value: "true_false", label: "True or false" },
  { value: "short_answer", label: "Short answer" },
  { value: "essay", label: "Essay (marked by hand)" },
] as const;

export const QUESTION_DIFFICULTIES = [
  { value: "easy", label: "Easy" },
  { value: "medium", label: "Medium" },
  { value: "hard", label: "Hard" },
] as const;

export const ASSESSMENT_KINDS = [
  { value: "quiz", label: "Quiz" },
  { value: "assignment", label: "Assignment" },
  { value: "practice", label: "Practice paper" },
] as const;

export const CHOICE_KINDS = ["multiple_choice", "true_false"] as const;

const choiceSchema = z.object({
  text: z.string().trim().min(1, "Every choice needs text.").max(300, "Keep it under 300 characters."),
  is_correct: z.boolean(),
});

export const questionSchema = z
  .object({
    text: z
      .string()
      .trim()
      .min(5, "Write the full question text.")
      .max(5000, "That question is too long."),
    subject: z.string().min(1, "Choose a subject."),
    topic: z.string(),
    kind: z.enum(["multiple_choice", "true_false", "short_answer", "essay"]),
    difficulty: z.enum(["easy", "medium", "hard"]),
    default_marks: z.number().int().min(1, "At least one mark.").max(100, "At most 100 marks."),
    answer_key: z.string().trim().max(200, "Keep the answer under 200 characters."),
    explanation: z.string().trim().max(5000, "Keep the explanation under 5000 characters."),
    choices: z.array(choiceSchema).max(10, "At most ten choices."),
  })
  .superRefine((values, ctx) => {
    const usesChoices = CHOICE_KINDS.includes(values.kind as (typeof CHOICE_KINDS)[number]);
    if (usesChoices) {
      if (values.choices.length < 2) {
        ctx.addIssue({
          code: "custom",
          path: ["choices"],
          message: "Provide at least two answer choices.",
        });
      }
      if (values.choices.filter((choice) => choice.is_correct).length !== 1) {
        ctx.addIssue({
          code: "custom",
          path: ["choices"],
          message: "Mark exactly one choice as correct.",
        });
      }
    } else if (values.choices.length > 0) {
      ctx.addIssue({
        code: "custom",
        path: ["choices"],
        message: "This question type does not use answer choices.",
      });
    }
    if (values.kind === "short_answer" && values.answer_key.trim() === "") {
      ctx.addIssue({
        code: "custom",
        path: ["answer_key"],
        message: "Short-answer questions need the expected answer.",
      });
    }
    if (values.kind === "essay" && values.answer_key.trim() !== "") {
      ctx.addIssue({
        code: "custom",
        path: ["answer_key"],
        message: "Essay questions are marked by hand; remove the answer key.",
      });
    }
  });

export const assessmentSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(4, "Give the assessment a descriptive title.")
      .max(180, "That title is too long."),
    instructions: z.string().trim().max(10000, "Keep the instructions under 10,000 characters."),
    kind: z.enum(["quiz", "assignment", "practice"]),
    subject: z.string().min(1, "Choose a subject."),
    topic: z.string(),
    academic_level: z.string(),
    opens_at: z.string().min(1, "Choose when it opens."),
    closes_at: z.string().min(1, "Choose when it closes."),
    duration_minutes: z
      .number()
      .int()
      .min(5, "At least 5 minutes.")
      .max(240, "At most 4 hours.")
      .nullable(),
    pass_mark: z.number().int().min(0, "Use 0 or more.").max(100, "Use 100 or less."),
    max_attempts: z.number().int().min(1, "At least one attempt.").max(10, "At most ten attempts."),
    shuffle_questions: z.boolean(),
    show_results_immediately: z.boolean(),
    requires_subscription: z.boolean(),
    allow_text_submission: z.boolean(),
    allow_file_submission: z.boolean(),
    allow_image_submission: z.boolean(),
  })
  .refine(
    (values) =>
      !values.opens_at || !values.closes_at || new Date(values.closes_at) > new Date(values.opens_at),
    { path: ["closes_at"], message: "The closing date must be after the opening date." },
  )
  .refine(
    (values) =>
      values.kind !== "assignment" ||
      values.allow_text_submission ||
      values.allow_file_submission ||
      values.allow_image_submission,
    {
      path: ["allow_file_submission"],
      message: "Assignments must accept text answers, files or photos.",
    },
  );

export const pastPaperSchema = z.object({
  subject: z.string().min(1, "Choose a subject."),
  topic: z.string(),
  exam_title: z
    .string()
    .trim()
    .min(4, "Give the paper a descriptive title.")
    .max(200, "That title is too long."),
  year: z.number().int().min(1990, "Use a year from 1990 onwards.").max(2100, "That year is too far ahead."),
  paper_label: z.string().trim().max(60, "Keep the label under 60 characters."),
  description: z.string().trim().max(4000, "Keep the description under 4000 characters."),
  instructions: z.string().trim().max(4000, "Keep the instructions under 4000 characters."),
});

export const gradeSchema = z.object({
  feedback: z.string().trim().max(5000, "Keep the feedback under 5000 characters."),
});

export type QuestionValues = z.infer<typeof questionSchema>;
export type AssessmentValues = z.infer<typeof assessmentSchema>;
export type PastPaperValues = z.infer<typeof pastPaperSchema>;
export type GradeValues = z.infer<typeof gradeSchema>;
