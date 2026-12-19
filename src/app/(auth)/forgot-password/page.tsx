import type { Metadata } from "next";
import Link from "next/link";

import { AuthShell } from "@/components/auth/auth-shell";

import { ForgotPasswordForm } from "./forgot-password-form";

export const metadata: Metadata = {
  title: "Reset password · Smart Revision",
  description: "Reset your Smart Revision account password.",
};

export default function ForgotPasswordPage() {
  return (
    <AuthShell
      eyebrow="Account recovery"
      title="Reset your password"
      description="Enter the email or phone number linked to your account and we will send you a reset link."
      footer={
        <>
          Remembered your password?{" "}
          <Link
            href="/login"
            className="rounded-sm font-semibold text-[#13502D] underline-offset-4 hover:underline focus-visible:ring-3 focus-visible:ring-[#15B54D]/50 focus-visible:outline-none"
          >
            Back to sign in
          </Link>
        </>
      }
    >
      <ForgotPasswordForm />
    </AuthShell>
  );
}
