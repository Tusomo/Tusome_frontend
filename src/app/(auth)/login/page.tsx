import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { AuthShell } from "@/components/auth/auth-shell";
import { Skeleton } from "@/components/ui/skeleton";

import { LoginForm } from "./login-form";

export const metadata: Metadata = {
  title: "Sign in · Smart Revision",
  description: "Sign in to your Smart Revision account.",
};

export default function LoginPage() {
  return (
    <AuthShell
      eyebrow="Sign in"
      title="Welcome back"
      description="Sign in to pick up your revision where you left off."
      footer={
        <>
          New here?{" "}
          <Link
            href="/register"
            className="rounded-sm font-semibold text-[#13502D] underline-offset-4 hover:underline focus-visible:ring-3 focus-visible:ring-[#15B54D]/50 focus-visible:outline-none"
          >
            Create an account
          </Link>
        </>
      }
    >
      <Suspense fallback={<Skeleton className="h-72 w-full" />}>
        <LoginForm />
      </Suspense>
    </AuthShell>
  );
}
