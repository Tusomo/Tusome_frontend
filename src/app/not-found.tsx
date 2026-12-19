import Link from "next/link";

import { Brand } from "@/components/brand";
import { HandwrittenUnderline } from "@/components/landing/handwritten-underline";

export default function NotFound() {
  return (
    <div className="sr-light-surface flex min-h-svh flex-col items-center justify-center gap-6 bg-[#EAF6ED] px-4 text-center text-[#092414]">
      <Brand className="text-[1.55rem]" />
      <div className="flex flex-col items-center space-y-2.5">
        <p className="text-xs font-semibold tracking-[0.14em] text-[#15B54D] uppercase">404</p>
        <h1 className="font-display text-4xl text-[#13502D] uppercase">
          We could not find that page
        </h1>
        <HandwrittenUnderline centered />
        <p className="max-w-sm text-sm leading-relaxed text-[#264D36]">
          The link may be outdated, or the page may have moved. Head back to your dashboard to keep
          going.
        </p>
      </div>
      <div className="flex flex-wrap items-center justify-center gap-3">
        <Link
          href="/dashboard"
          className="inline-flex items-center justify-center rounded-full border border-[#13502D] bg-[#15B54D] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#12A043]"
        >
          Go to dashboard
        </Link>
        <Link
          href="/"
          className="inline-flex items-center justify-center rounded-full border border-[#13502D] bg-[#FAFDFB] px-5 py-2.5 text-sm font-semibold text-[#13502D] transition-colors hover:bg-[#DDF2E3]"
        >
          Home
        </Link>
      </div>
    </div>
  );
}
