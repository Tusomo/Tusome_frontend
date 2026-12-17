/** Zod schemas for timetable configuration, lessons and temporary changes. */
import { z } from "zod";

const name = (label: string, max = 80) =>
  z
    .string()
    .trim()
    .min(2, `Enter ${label}.`)
    .max(max, `Keep ${label} under ${max} characters.`);

const optionalId = z.string();

export const termSchema = z
  .object({
    name: name("a term name", 60),
    start_date: z.string().min(1, "Choose a start date."),
    end_date: z.string().min(1, "Choose an end date."),
    is_current: z.boolean(),
  })
  .refine((values) => values.start_date <= values.end_date, {
    path: ["end_date"],
    message: "The end date must be on or after the start date.",
  });

export const timeSlotSchema = z
  .object({
    label: name("a period name", 60),
    kind: z.enum(["lesson", "break", "lunch"]),
    start_time: z.string().min(1, "Choose a start time."),
    end_time: z.string().min(1, "Choose an end time."),
    order: z.number().int().min(0, "Use 0 or more.").max(999),
    is_active: z.boolean(),
  })
  .refine((values) => values.start_time < values.end_time, {
    path: ["end_time"],
    message: "A period must end after it starts.",
  });

export const classroomSchema = z.object({
  name: name("a classroom name", 80),
  capacity: z
    .number()
    .int()
    .min(1, "At least one seat.")
    .max(1000, "At most 1000 seats.")
    .nullable(),
  building: z.string().trim().max(80, "Keep the building under 80 characters."),
  is_active: z.boolean(),
});

export const classSubjectSchema = z.object({
  level: z.string().min(1, "Choose a class."),
  subject: z.string().min(1, "Choose a subject."),
  weekly_periods: z.number().int().min(1, "At least one period.").max(40, "At most 40 periods."),
  is_active: z.boolean(),
});

export const teachingAssignmentSchema = z.object({
  level: z.string().min(1, "Choose a class."),
  subject: z.string().min(1, "Choose a subject."),
  teacher: z.string().min(1, "Choose a tutor."),
  is_active: z.boolean(),
});

export const timetableSchema = z.object({
  term: z.string().min(1, "Choose the term."),
  name: z.string().trim().max(120, "Keep the label under 120 characters."),
  notes: z.string().trim().max(2000, "Keep the notes under 2000 characters."),
});

export const timetableDetailsSchema = z.object({
  name: z.string().trim().max(120, "Keep the label under 120 characters."),
  notes: z.string().trim().max(2000, "Keep the notes under 2000 characters."),
});

/** One lesson in the weekly grid: a class, subject, tutor, day and period. */
export const timetableEntrySchema = z.object({
  level: z.string().min(1, "Choose a class."),
  subject: z.string().min(1, "Choose a subject."),
  teacher: z.string().min(1, "Choose the tutor who teaches it."),
  classroom: optionalId,
  day_of_week: z.enum(["0", "1", "2", "3", "4", "5", "6"]),
  time_slot: z.string().min(1, "Choose a period."),
  lesson_type: z.enum(["regular", "practical", "double", "remedial"]),
  notes: z.string().trim().max(300, "Keep the note under 300 characters."),
});

/** A temporary cancellation, cover teacher or room change for one date. */
export const timetableChangeSchema = z
  .object({
    entry: z.string().min(1, "Choose the lesson."),
    date: z.string().min(1, "Choose the date."),
    kind: z.enum(["cancelled", "substituted", "room_changed"]),
    substitute_teacher: optionalId,
    replacement_classroom: optionalId,
    note: z.string().trim().max(300, "Keep the note under 300 characters."),
  })
  .superRefine((values, context) => {
    if (values.kind === "substituted" && values.substitute_teacher === "") {
      context.addIssue({
        code: "custom",
        path: ["substitute_teacher"],
        message: "Choose the teacher who will cover this lesson.",
      });
    }
    if (values.kind === "room_changed" && values.replacement_classroom === "") {
      context.addIssue({
        code: "custom",
        path: ["replacement_classroom"],
        message: "Choose the classroom for this lesson.",
      });
    }
  });

export type TermValues = z.infer<typeof termSchema>;
export type TimeSlotValues = z.infer<typeof timeSlotSchema>;
export type ClassroomValues = z.infer<typeof classroomSchema>;
export type ClassSubjectValues = z.infer<typeof classSubjectSchema>;
export type TeachingAssignmentValues = z.infer<typeof teachingAssignmentSchema>;
export type TimetableValues = z.infer<typeof timetableSchema>;
export type TimetableDetailsValues = z.infer<typeof timetableDetailsSchema>;
export type TimetableEntryValues = z.infer<typeof timetableEntrySchema>;
export type TimetableChangeValues = z.infer<typeof timetableChangeSchema>;
