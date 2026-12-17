/** Zod schemas shared by the auth forms. Mirrors backend validation rules. */
import { z } from "zod";

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const phonePattern = /^\+?[\d\s().-]{7,}$/;

const identifier = z
  .string()
  .trim()
  .min(1, "Enter your email address or phone number.")
  .refine(
    (value) => emailPattern.test(value) || phonePattern.test(value),
    "Enter a valid email address or phone number.",
  );

const name = (label: string) =>
  z.string().trim().min(1, `Enter your ${label}.`).max(150, "That name is too long.");

const strongPassword = z
  .string()
  .min(10, "Use at least 10 characters.")
  .max(128, "Use 128 characters or fewer.");

export const loginSchema = z.object({
  identifier,
  password: z.string().min(1, "Enter your password."),
});

export const registerSchema = z
  .object({
    first_name: name("first name"),
    last_name: name("last name"),
    identifier,
    password: strongPassword,
    password_confirm: z.string().min(1, "Confirm your password."),
  })
  .refine((values) => values.password === values.password_confirm, {
    path: ["password_confirm"],
    message: "Passwords do not match.",
  });

export const changePasswordSchema = z
  .object({
    current_password: z.string().min(1, "Enter your current password."),
    new_password: strongPassword,
    confirm_new_password: z.string().min(1, "Confirm your new password."),
  })
  .refine((values) => values.new_password === values.confirm_new_password, {
    path: ["confirm_new_password"],
    message: "Passwords do not match.",
  });

export const profileSchema = z.object({
  first_name: name("first name"),
  last_name: name("last name"),
});

export type LoginValues = z.infer<typeof loginSchema>;
export type RegisterValues = z.infer<typeof registerSchema>;
export type ChangePasswordValues = z.infer<typeof changePasswordSchema>;
export type ProfileValues = z.infer<typeof profileSchema>;
