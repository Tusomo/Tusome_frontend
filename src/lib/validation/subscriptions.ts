/** Zod schemas for plans, subscriptions and online payments. */
import { z } from "zod";

export const BILLING_PERIODS = [
  { value: "weekly", label: "Weekly" },
  { value: "fortnightly", label: "Every two weeks" },
  { value: "monthly", label: "Monthly" },
  { value: "half_yearly", label: "Every six months" },
  { value: "termly", label: "Termly" },
  { value: "yearly", label: "Yearly" },
  { value: "custom", label: "Custom period" },
] as const;

const pricePattern = /^\d{1,8}(\.\d{1,2})?$/;

export const planSchema = z
  .object({
    name: z.string().trim().min(3, "Enter a plan name.").max(120, "That name is too long."),
    code: z
      .string()
      .trim()
      .min(2, "Enter a plan code.")
      .max(30, "Use 30 characters or fewer."),
    description: z.string().trim().max(2000, "Keep the description under 2000 characters."),
    billing_period: z.enum([
      "weekly",
      "fortnightly",
      "monthly",
      "half_yearly",
      "termly",
      "yearly",
      "custom",
    ]),
    duration_days: z.number().int().min(1, "At least one day.").max(730, "Use 730 days or fewer."),
    price_amount: z
      .string()
      .trim()
      .regex(pricePattern, "Enter an amount such as 1500.00."),
    currency: z
      .string()
      .trim()
      .length(3, "Use a three-letter currency code."),
    trial_days: z.number().int().min(0).max(365),
    subject_limit: z
      .string()
      .trim()
      .refine(
        (value) => value === "" || /^([1-9]|1[0-9]|20)$/.test(value),
        "Use a whole number from 1 to 20, or leave blank for every subject.",
      ),
    includes_classes: z.boolean(),
    class_limit: z
      .string()
      .trim()
      .refine(
        (value) => value === "" || /^\d{1,3}$/.test(value),
        "Use a whole number, or leave blank for unlimited.",
      ),
    is_active: z.boolean(),
    is_featured: z.boolean(),
    order: z.number().int().min(0).max(999),
  })
  .refine((values) => values.trial_days < values.duration_days, {
    path: ["trial_days"],
    message: "A trial must be shorter than the paid period.",
  });

/** Mobile money is the only method students may pay with. */
const phonePattern = /^\+?[0-9][0-9\s-]{6,}$/;

/**
 * E.164 sanity check for the market MarzPay collects in. A Ugandan wallet is
 * `+256` plus nine digits (`0772 123 456` nationally); a stray extra digit can
 * never receive a USSD prompt, so it is refused before the API call.
 */
export function isValidWalletNumber(value: string): boolean {
  const digits = value.replace(/\D/g, "");
  if (digits.length === 0) return false;
  if (digits.startsWith("256")) return digits.length === 12;
  if (digits.startsWith("0")) return digits.length === 10;
  return digits.length >= 9 && digits.length <= 15;
}

const phoneField = z
  .string()
  .trim()
  .max(20, "Use 20 characters or fewer.")
  .refine(
    (value) => value === "" || (phonePattern.test(value) && isValidWalletNumber(value)),
    "Enter a valid mobile money number, e.g. 0772 123 456.",
  );

export const startSubscriptionSchema = z.object({
  /** Subjects the student picked; validated against the plan allowance below. */
  subjects: z.array(z.string()),
  /** Wallet that receives the prompt; required for a paid plan. */
  phone_number: phoneField,
});

/**
 * The plan's subject allowance decides how many subjects are acceptable.
 * ``null`` means the plan covers every subject, so the selection is optional.
 */
function addSubjectAllowanceIssues(
  subjects: string[],
  limit: number | null,
  context: z.RefinementCtx,
) {
  if (limit === null) return;
  if (subjects.length === 0) {
    context.addIssue({
      code: "custom",
      path: ["subjects"],
      message: "Choose at least one subject.",
    });
    return;
  }
  if (subjects.length > limit) {
    context.addIssue({
      code: "custom",
      path: ["subjects"],
      message: `This plan covers ${limit} subject${limit === 1 ? "" : "s"}.`,
    });
  }
}

export function startSubscriptionSchemaFor(limit: number | null, requirePhone = false) {
  return startSubscriptionSchema
    .superRefine((values, context) => {
      addSubjectAllowanceIssues(values.subjects, limit, context);
    })
    .superRefine((values, context) => {
      if (requirePhone && values.phone_number === "") {
        context.addIssue({
          code: "custom",
          path: ["phone_number"],
          message: "Enter the number that will receive the payment prompt.",
        });
      }
    });
}

/** An administrator creates a plan for a student; payment is always online. */
export const adminGrantSchema = z.object({
  student: z.string().min(1, "Choose the student who receives the plan."),
  plan: z.string().min(1, "Choose the plan to create."),
  subjects: z.array(z.string()),
  /** True cancels the student's open subscription before granting this plan. */
  replace: z.boolean(),
});


export const subscriptionSubjectsSchema = z.object({
  subjects: z.array(z.string()).min(1, "Choose at least one subject."),
});

export const PLAN_CHANGE_TIMINGS = [
  { value: "immediate", label: "Now — the new period starts today" },
  { value: "period_end", label: "At the end of my current period" },
] as const;

export const changePlanSchema = z.object({
  effective: z.enum(["immediate", "period_end"]),
  /** Wallet that receives the prompt; required for a paid target. */
  phone_number: phoneField,
});

/** A paid target needs the wallet; a free target applies without one. */
export function changePlanSchemaFor(requirePhone: boolean) {
  return changePlanSchema.superRefine((values, context) => {
    if (requirePhone && values.phone_number === "") {
      context.addIssue({
        code: "custom",
        path: ["phone_number"],
        message: "Enter the number that will receive the payment prompt.",
      });
    }
  });
}

/** Subject cart checkout: the API only receives ids and the wallet number. */
export const subjectCheckoutSchema = z.object({
  subjects: z.array(z.string()).min(1, "Choose at least one subject."),
  phone_number: phoneField,
});

export function subjectCheckoutSchemaFor(requirePhone: boolean) {
  return subjectCheckoutSchema.superRefine((values, context) => {
    if (requirePhone && values.phone_number === "") {
      context.addIssue({
        code: "custom",
        path: ["phone_number"],
        message: "Enter the number that will receive the payment prompt.",
      });
    }
  });
}

/** An administrator grants a subject cart to a student. */
export const adminSubjectGrantSchema = z.object({
  student: z.string().min(1, "Choose the student who receives the subscription."),
  subjects: z.array(z.string()).min(1, "Choose at least one subject."),
  replace: z.boolean(),
});

export type SubjectCheckoutValues = z.infer<typeof subjectCheckoutSchema>;
export type AdminSubjectGrantValues = z.infer<typeof adminSubjectGrantSchema>;
export type PlanValues = z.infer<typeof planSchema>;
export type StartSubscriptionValues = z.infer<typeof startSubscriptionSchema>;
export type AdminGrantValues = z.infer<typeof adminGrantSchema>;
export type SubscriptionSubjectsValues = z.infer<typeof subscriptionSubjectsSchema>;
export type ChangePlanValues = z.infer<typeof changePlanSchema>;
