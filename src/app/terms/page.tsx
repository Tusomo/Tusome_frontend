import type { Metadata } from "next";
import Link from "next/link";

import { Brand } from "@/components/brand";
import { HandwrittenUnderline } from "@/components/landing/handwritten-underline";

export const metadata: Metadata = {
  title: "Terms of Service · Smart Revision",
  description: "Terms of Service for using Smart Revision.",
};

export default function TermsPage() {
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
            <h1 className="font-display text-4xl text-[#13502D] uppercase">Terms of Service</h1>
            <HandwrittenUnderline />
          </div>
          <div className="space-y-4 text-sm leading-relaxed text-[#264D36]">
            <p>
              By creating an account or using Smart Revision, you agree to use revision materials,
              past papers, and tutor feedback solely for personal academic study or authorised
              teaching.
            </p>
            <p>
              Each student account is intended for individual use on one active device at a time.
              Redistributing or sharing licensed course resources outside your workspace is not
              permitted.
            </p>
            <p>
              Questions about these terms can be raised with your school administrator or tutor
              coordinator.
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
