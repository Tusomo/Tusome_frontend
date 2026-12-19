"use client";

import { useState } from "react";
import { toast } from "sonner";

import { cn } from "@/lib/utils";

type GoogleAuthButtonProps = {
  className?: string;
  label?: string;
};

/**
 * Authentic multi-color Google sign-in button (intentionally unthemed).
 * Redirects to NEXT_PUBLIC_GOOGLE_AUTH_URL when configured on the backend.
 */
export function GoogleAuthButton({
  className,
  label = "Continue with Google",
}: GoogleAuthButtonProps) {
  const [loading, setLoading] = useState(false);

  const handleClick = () => {
    const googleUrl = process.env.NEXT_PUBLIC_GOOGLE_AUTH_URL;
    if (googleUrl) {
      setLoading(true);
      window.location.assign(googleUrl);
      return;
    }

    toast.info("Google sign-in is not yet connected in this environment. Use your email or phone number above.");
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={loading}
      className={cn(
        "flex h-[42px] w-full cursor-pointer items-center justify-center gap-2.5 rounded-[8px] border border-[#DADCE0] bg-white px-4 text-sm font-medium text-[#3C4043] shadow-[0_1px_2px_rgba(60,64,67,0.08)] transition-all hover:bg-[#F8F9FA] active:scale-[0.985] disabled:pointer-events-none disabled:opacity-60 focus-visible:ring-3 focus-visible:ring-[#4285F4]/35 focus-visible:outline-none",
        className,
      )}
    >
      <svg
        width="18"
        height="18"
        viewBox="0 0 24 24"
        aria-hidden="true"
        className="shrink-0"
      >
        <path
          d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
          fill="#4285F4"
        />
        <path
          d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
          fill="#34A853"
        />
        <path
          d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
          fill="#FBBC05"
        />
        <path
          d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
          fill="#EA4335"
        />
      </svg>
      <span>{loading ? "Redirecting to Google…" : label}</span>
    </button>
  );
}

export function AuthDivider({ label = "or" }: { label?: string }) {
  return (
    <div className="flex items-center gap-3 py-0.5" role="separator">
      <span className="h-px flex-1 bg-[#D6E8DC]" aria-hidden="true" />
      <span className="text-xs font-medium text-[#547A63]">{label}</span>
      <span className="h-px flex-1 bg-[#D6E8DC]" aria-hidden="true" />
    </div>
  );
}
