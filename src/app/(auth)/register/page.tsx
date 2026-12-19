import type { Metadata } from "next";
import Link from "next/link";

import { AuthShell } from "@/components/auth/auth-shell";

import { RegisterForm } from "./register-form";

export const metadata: Metadata = {
  title: "Create account · Smart Revision",
  description: "Create your Smart Revision account and start revising smarter.",
};

export default function RegisterPage() {
  return (
    <AuthShell
      compact
      eyebrow="Get started"
      title="Create your account"
      description="Set up a free account to track revision sessions and progress."
      footer={
        <>
          Already have an account?{" "}
          <Link
            href="/login"
            className="rounded-sm font-semibold text-[#13502D] underline-offset-4 hover:underline focus-visible:ring-3 focus-visible:ring-[#15B54D]/50 focus-visible:outline-none"
          >
            Sign in
          </Link>
        </>
      }
    >
      <RegisterForm />
    </AuthShell>
  );
}
