/** Zod schemas for the admin, tutor and student consoles. */
import { z } from "zod";

export const RESOURCE_TYPES = [
  { value: "notes", label: "Notes & summaries" },
  { value: "pdf", label: "PDF document" },
  { value: "video", label: "Recorded video" },
  { value: "link", label: "External link" },
  { value: "other", label: "Other resource" },
] as const;

export const subjectSchema = z.object({
  name: z.string().trim().min(2, "Enter a subject name.").max(120, "That name is too long."),
  code: z
    .string()
    .trim()
    .min(2, "Enter a subject code.")
    .max(20, "Use 20 characters or fewer."),
  description: z.string().trim().max(2000, "Keep the description under 2000 characters."),
  order: z.number().int().min(0, "Use 0 or more.").max(999, "Use 999 or less."),
});

export const topicSchema = z.object({
  title: z.string().trim().min(2, "Enter a topic title.").max(160, "That title is too long."),
  description: z.string().trim().max(2000, "Keep the description under 2000 characters."),
  order: z.number().int().min(0).max(999),
});

export const createUserSchema = z
  .object({
    first_name: z.string().trim().min(1, "Enter a first name.").max(150),
    last_name: z.string().trim().min(1, "Enter a last name.").max(150),
    email: z.string().trim().min(1, "Enter an email address.").email("Enter a valid email."),
    phone: z.string().trim().max(32, "Use 32 characters or fewer."),
    role: z.enum(["student", "tutor", "staff", "admin"]),
    academic_level: z.string(),
    qualification: z.string().trim().max(200, "Use 200 characters or fewer."),
    password: z.string().min(10, "Use at least 10 characters.").max(128),
    password_confirm: z.string().min(1, "Confirm the password."),
  })
  .refine((values) => values.password === values.password_confirm, {
    path: ["password_confirm"],
    message: "Passwords do not match.",
  })
  .refine(
    (values) => values.role !== "tutor" || values.qualification.trim().length > 0,
    { path: ["qualification"], message: "Add the tutor's qualification." },
  );

export const uploadResourceSchema = z.object({
  subject: z.string().min(1, "Choose a subject."),
  topic: z.string().min(1, "Choose a topic."),
  level: z.string().min(1, "Choose the class level this resource is for."),
  title: z.string().trim().min(3, "Give the resource a title.").max(200),
  description: z.string().trim().max(2000, "Keep the description under 2000 characters."),
  content_type: z.enum(["notes", "pdf", "video", "link", "other"]),
  external_url: z
    .string()
    .trim()
    .max(500)
    .refine(
      (value) => value === "" || /^https?:\/\/.+/i.test(value),
      "Enter a full http(s) link.",
    ),
});

export const reviewNoteSchema = z.object({
  note: z
    .string()
    .trim()
    .min(3, "Explain the decision so the tutor can act on it.")
    .max(1000, "Keep the note under 1000 characters."),
});

export const levelSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Enter the class name, e.g. S1.")
    .max(60, "Use 60 characters or fewer."),
  description: z.string().trim().max(200, "Keep the description under 200 characters."),
  order: z.number().int().min(0, "Use 0 or more.").max(999, "Use 999 or less."),
  is_active: z.boolean(),
});

export const whiteboardSchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, "Give the whiteboard a title.")
    .max(200, "Use 200 characters or fewer."),
  description: z.string().trim().max(2000, "Keep the description under 2000 characters."),
});

export const studentProfileSchema = z.object({
  academic_level: z.string().min(1, "Choose your class level."),
  subject_ids: z.array(z.string()),
});

export type WhiteboardValues = z.infer<typeof whiteboardSchema>;

export type LevelValues = z.infer<typeof levelSchema>;

export type SubjectValues = z.infer<typeof subjectSchema>;
export type TopicValues = z.infer<typeof topicSchema>;
export type CreateUserValues = z.infer<typeof createUserSchema>;
export type UploadResourceValues = z.infer<typeof uploadResourceSchema>;
export type ReviewNoteValues = z.infer<typeof reviewNoteSchema>;
export type StudentProfileValues = z.infer<typeof studentProfileSchema>;
