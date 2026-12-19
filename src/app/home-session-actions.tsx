"use client";

import Link from "next/link";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

import { TactilePill } from "@/components/landing/motion-primitives";

/**
 * Session-aware calls to action for the landing page.
 *
 * `/` is a fully static marketing page: the server never reads the auth cookies
 * for it. `SessionProvider` asks the BFF (`GET /api/auth/session`, which owns the
 * httpOnly cookies) once, on the client, and the CTAs upgrade from the honest
 * signed-out default.
 */

const SignedInContext = createContext(false);

export function useSignedIn() {
  return useContext(SignedInContext);
}

export function SessionProvider({ children }: { children: ReactNode }) {
  const [signedIn, setSignedIn] = useState(false);

  useEffect(() => {
    const controller = new AbortController();

    fetch("/api/auth/session", {
      credentials: "same-origin",
      headers: { Accept: "application/json" },
      signal: controller.signal,
    })
      .then((response) => {
        if (!controller.signal.aborted) setSignedIn(response.ok);
      })
      .catch(() => {
        // A failed probe must never break the marketing page.
      });

    return () => controller.abort();
  }, []);

  return <SignedInContext.Provider value={signedIn}>{children}</SignedInContext.Provider>;
}

export function SessionHeaderActions() {
  const signedIn = useContext(SignedInContext);

  if (signedIn) {
    return (
      <TactilePill>
        <Link
          href="/dashboard"
          className="inline-flex items-center justify-center rounded-full border border-[#13502D] bg-[#15B54D] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#12A043] focus-visible:ring-3 focus-visible:ring-[#15B54D]/50 focus-visible:outline-none sm:px-5 sm:text-sm"
        >
          Dashboard
        </Link>
      </TactilePill>
    );
  }

  return (
    <div className="flex items-center gap-2 sm:gap-3">
      <Link
        href="/login"
        className="rounded-full px-3 py-1.5 text-sm font-medium text-[#13502D] transition-colors hover:bg-[#EAF6ED] focus-visible:ring-3 focus-visible:ring-[#15B54D]/50 focus-visible:outline-none"
      >
        Sign in
      </Link>
      <TactilePill>
        <Link
          href="/register"
          className="inline-flex items-center justify-center rounded-full border border-[#13502D] bg-[#15B54D] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#12A043] focus-visible:ring-3 focus-visible:ring-[#15B54D]/50 focus-visible:outline-none sm:px-5 sm:text-sm"
        >
          Get started
        </Link>
      </TactilePill>
    </div>
  );
}

export function SessionHeroActions() {
  const signedIn = useContext(SignedInContext);

  return (
    <div className="flex w-full flex-col gap-2.5 pt-1 sm:w-auto sm:flex-row sm:items-center sm:gap-3">
      <TactilePill className="w-full sm:w-auto">
        <Link
          href={signedIn ? "/dashboard" : "/register"}
          className="inline-flex h-12 w-full items-center justify-center rounded-full border border-[#092414] bg-[#FFD926] px-6 text-sm font-semibold text-[#092414] shadow-[0_4px_14px_rgba(9,36,20,0.14)] transition-colors hover:bg-[#F5CC14] focus-visible:ring-3 focus-visible:ring-[#092414]/40 focus-visible:outline-none sm:h-11 sm:w-auto"
        >
          {signedIn ? "Go to dashboard" : "Create free account"}
        </Link>
      </TactilePill>
      <TactilePill className="w-full sm:w-auto">
        <Link
          href={signedIn ? "/settings" : "/login"}
          className="inline-flex h-12 w-full items-center justify-center rounded-full border border-[#092414] bg-[#FAFDFB] px-6 text-sm font-semibold text-[#092414] shadow-[0_4px_12px_rgba(9,36,20,0.08)] transition-colors hover:bg-[#DDF2E3] focus-visible:ring-3 focus-visible:ring-[#092414]/40 focus-visible:outline-none sm:h-11 sm:w-auto"
        >
          {signedIn ? "Account settings" : "Sign in"}
        </Link>
      </TactilePill>
    </div>
  );
}

export function SessionCtaActions() {
  const signedIn = useContext(SignedInContext);

  return (
    <div className="flex w-full flex-col gap-2.5 pt-1 sm:w-auto sm:flex-row sm:items-center sm:gap-3">
      <TactilePill className="w-full sm:w-auto">
        <Link
          href={signedIn ? "/dashboard" : "/register"}
          className="inline-flex h-12 w-full items-center justify-center rounded-full border border-[#13502D] bg-[#FFD926] px-6 text-sm font-semibold text-[#092414] transition-colors hover:bg-[#F5CC14] focus-visible:ring-3 focus-visible:ring-[#15B54D]/50 focus-visible:outline-none sm:h-11 sm:w-auto"
        >
          {signedIn ? "Go to dashboard" : "Create free account"}
        </Link>
      </TactilePill>
      <TactilePill className="w-full sm:w-auto">
        <Link
          href={signedIn ? "/settings" : "/login"}
          className="inline-flex h-12 w-full items-center justify-center rounded-full border border-[#13502D] bg-[#FAFDFB] px-6 text-sm font-semibold text-[#13502D] transition-colors hover:bg-[#DDF2E3] focus-visible:ring-3 focus-visible:ring-[#15B54D]/50 focus-visible:outline-none sm:h-11 sm:w-auto"
        >
          {signedIn ? "Account settings" : "I already have an account"}
        </Link>
      </TactilePill>
    </div>
  );
}
