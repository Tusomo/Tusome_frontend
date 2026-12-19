"use client";

import { ArrowLeft } from "lucide-react";
import { useRouter } from "next/navigation";

import { cn } from "@/lib/utils";

type BackButtonProps = {
  fallbackHref?: string;
  label?: string;
  className?: string;
};

/**
 * Returns the user to the previous in-app page, falling back cleanly to
 * `fallbackHref` when the page was opened directly in a new tab.
 */
export function BackButton({
  fallbackHref = "/",
  label = "Back",
  className,
}: BackButtonProps) {
  const router = useRouter();

  const handleBack = () => {
    if (typeof window !== "undefined") {
      const sameOriginReferrer =
        document.referrer && document.referrer.startsWith(window.location.origin);

      if (sameOriginReferrer && window.history.length > 1) {
        router.back();
        return;
      }
    }

    router.push(fallbackHref);
  };

  return (
    <button
      type="button"
      onClick={handleBack}
      className={cn(
        "inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#13502D] bg-[#FAFDFB] px-3.5 py-1.5 text-xs font-semibold text-[#13502D] shadow-[0_2px_8px_rgba(19,80,45,0.06)] transition-all hover:bg-[#DDF2E3] active:scale-95 focus-visible:ring-3 focus-visible:ring-[#15B54D]/50 focus-visible:outline-none sm:px-4 sm:py-2 sm:text-sm",
        className,
      )}
    >
      <ArrowLeft className="size-3.5 sm:size-4" aria-hidden="true" />
      <span>{label}</span>
    </button>
  );
}
