import type { Metadata } from "next";
import Link from "next/link";

import { Brand } from "@/components/brand";
import { HandwrittenUnderline } from "@/components/landing/handwritten-underline";

export const metadata: Metadata = {
  title: "Privacy Policy · Smart Revision",
  description: "How Smart Revision protects student and tutor privacy.",
};

export default function PrivacyPage() {
  return (
    <div className="flex min-h-svh flex-col bg-[#EAF6ED] text-[#092414]">
      <header className="px-4 pt-6 sm:px-6">
        <div className="mx-auto flex w-full max-w-[820px] items-center justify-between">
          <Brand />
          <Link
            href="/"
            className="rounded-full border border-[#13502D] bg-[#FAFDFB] px-4 py-1.5 text-xs font-semibold text-[#13502D] transition-colors hover:bg-[#DDF2E3]"
          >
            Back to home
          </Link>
        </div>
      </header>

      <main className="mx-auto w-full max-w-[820px] flex-1 px-4 py-12 sm:px-6">
        <div className="space-y-6 rounded-[24px] border-[1.5px] border-[#165B33] bg-[#FAFDFB] p-6 sm:p-10">
          <div className="space-y-2">
            <p className="text-xs font-semibold tracking-[0.14em] text-[#15B54D] uppercase">
              Legal
            </p>
            <h1 className="font-display text-4xl text-[#13502D] uppercase">Privacy Policy</h1>
            <HandwrittenUnderline />
          </div>
          <div className="space-y-4 text-sm leading-relaxed text-[#264D36]">
            <p>
              Smart Revision is private by default. Your revision notes, submitted assessments,
              and marked feedback are visible only to you and your assigned tutors.
            </p>
            <p>
              We store only the account and study details required to filter your syllabus, track
              session progress, and keep your account secure via httpOnly authentication cookies.
            </p>
            <p>
              We never sell student data or publish personal study progress publicly.
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
