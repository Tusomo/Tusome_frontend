/** Zod schemas for scheduling and cancelling online classes. */
import { z } from "zod";

const secureUrl = /^https:\/\/.+/i;

export const classSchema = z.object({
  title: z
    .string()
    .trim()
    .min(4, "Give the class a descriptive title.")
    .max(160, "That title is too long."),
  description: z.string().trim().max(2000, "Keep the description under 2000 characters."),
  subject: z.string().min(1, "Choose a subject."),
  level: z.string().min(1, "Choose a class level."),
  topic: z.string(),
  starts_at: z.string().min(1, "Choose a date and time."),
  duration_minutes: z.number().int().min(15, "At least 15 minutes.").max(240, "At most 4 hours."),
  capacity: z.number().int().min(1, "At least one seat.").max(500, "At most 500 seats."),
  requires_subscription: z.boolean(),
  /** Ask Zoom for a cloud recording of this lesson. */
  recording_enabled: z.boolean(),
});

export const cancelClassSchema = z.object({
  reason: z
    .string()
    .trim()
    .min(3, "Explain why the class is cancelled.")
    .max(500, "Keep the reason under 500 characters."),
});

export const classMaterialSchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, "Give the material a descriptive title.")
    .max(160, "That title is too long."),
  description: z.string().trim().max(1000, "Keep the description under 1000 characters."),
  external_url: z
    .string()
    .trim()
    .refine((value) => value === "" || secureUrl.test(value), "Use a secure (https) link."),
});

export type ClassValues = z.infer<typeof classSchema>;
export type CancelClassValues = z.infer<typeof cancelClassSchema>;
export type ClassMaterialValues = z.infer<typeof classMaterialSchema>;

/** The single end-of-class note a student leaves for their tutor and the admins. */
export const classCommentSchema = z.object({
  body: z
    .string()
    .trim()
    .min(3, "Write a short note about the class.")
    .max(1000, "Keep the note under 1000 characters."),
});

export type ClassCommentValues = z.infer<typeof classCommentSchema>;
