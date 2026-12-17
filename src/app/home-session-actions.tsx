"use client";

import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

import { Button } from "@/components/ui/button";

/**
 * Session-aware calls to action for the landing page.
 *
 * `/` is a fully static marketing page: the server never reads the auth cookies
 * for it. `SessionProvider` asks the BFF (`GET /api/auth/session`, which owns the
 * httpOnly cookies) once, on the client, and the CTAs upgrade from the honest
 * signed-out default. Keeping the cookie read out of the server render is what
 * makes the route immune to the cookie-in-cache-phase 500 documented in
 * `next.config.ts` and `docs/ARCHITECTURE.md`.
 */

const SignedInContext = createContext(false);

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
        // A failed probe must never break the marketing page: the CTAs keep
        // pointing at /login and /register, which are always safe destinations.
      });

    return () => controller.abort();
  }, []);

  return <SignedInContext.Provider value={signedIn}>{children}</SignedInContext.Provider>;
}

export function SessionHeaderActions() {
  const signedIn = useContext(SignedInContext);

  if (signedIn) {
    return (
      <Button asChild size="sm">
        <Link href="/dashboard">Dashboard</Link>
      </Button>
    );
  }

  return (
    <>
      <Button asChild variant="ghost" size="sm" className="hidden sm:inline-flex">
        <Link href="/login">Sign in</Link>
      </Button>
      <Button asChild size="sm">
        <Link href="/register">Get started</Link>
      </Button>
    </>
  );
}

/**
 * Calls to action for the closing band, which sits on a `bg-primary` surface.
 * The primary button is brand gold with `--sr-on-accent` ink so it stays legible
 * against blue in both themes (see the gold-on-light rule in `skills/ui-ux.md`).
 */
export function SessionCtaActions() {
  const signedIn = useContext(SignedInContext);

  return (
    <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-center">
      <Button
        asChild
        size="lg"
        className="h-11 bg-brand-gold px-5 text-sr-on-accent hover:bg-brand-gold/90"
      >
        <Link href={signedIn ? "/dashboard" : "/register"}>
          {signedIn ? "Go to dashboard" : "Create free account"}
          <ArrowRight className="size-4" aria-hidden />
        </Link>
      </Button>
      <Link
        href={signedIn ? "/settings" : "/login"}
        className="rounded-md px-1 py-2 text-sm font-medium text-primary-foreground/90 underline-offset-4 transition-colors hover:text-primary-foreground hover:underline focus-visible:ring-3 focus-visible:ring-primary-foreground/50 focus-visible:outline-none"
      >
        {signedIn ? "Account settings" : "I already have an account"}
      </Link>
    </div>
  );
}

export function SessionHeroActions() {
  const signedIn = useContext(SignedInContext);

  return (
    <div className="flex flex-col gap-2 sm:flex-row">
      <Button asChild size="lg">
        <Link href={signedIn ? "/dashboard" : "/register"}>
          {signedIn ? "Go to dashboard" : "Create free account"}
          <ArrowRight className="size-4" aria-hidden />
        </Link>
      </Button>
      <Button asChild size="lg" variant="outline">
        <Link href={signedIn ? "/settings" : "/login"}>
          {signedIn ? "Account settings" : "Sign in"}
        </Link>
      </Button>
    </div>
  );
}
