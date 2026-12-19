"use client";

import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useEffect, useState } from "react";

import { Brand } from "@/components/brand";
import { SessionHeaderActions, useSignedIn } from "@/app/home-session-actions";

const NAV_LINKS = [
  { href: "#features", label: "Features" },
  { href: "#how-it-works", label: "How it works" },
  { href: "#audiences", label: "Students & tutors" },
];

export function SiteHeader() {
  const [open, setOpen] = useState(false);
  const signedIn = useSignedIn();

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  return (
    <header className="fixed inset-x-0 top-3 z-50 px-3 sm:top-4 sm:px-6">
      <div className="mx-auto w-full max-w-[1080px]">
        <div className="flex items-center justify-between gap-3 rounded-full border border-[#13502D] bg-[#FAFDFB]/95 px-4 py-2 shadow-[0_6px_22px_rgba(19,80,45,0.12)] backdrop-blur-md sm:px-5 sm:py-2.5">
          <Brand className="text-[1.25rem] sm:text-[1.45rem]" />

          <nav aria-label="Primary" className="hidden items-center gap-6 md:flex">
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="rounded-full px-2 py-1 text-sm font-medium text-[#264D36] transition-colors hover:text-[#092414] focus-visible:ring-3 focus-visible:ring-[#15B54D]/50 focus-visible:outline-none"
              >
                {link.label}
              </a>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <div className="hidden md:block">
              <SessionHeaderActions />
            </div>

            {/* Mobile compact CTA + Hamburger menu toggle */}
            <Link
              href={signedIn ? "/dashboard" : "/register"}
              className="inline-flex items-center justify-center rounded-full border border-[#13502D] bg-[#15B54D] px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#12A043] md:hidden"
            >
              {signedIn ? "Dashboard" : "Get started"}
            </Link>

            <button
              type="button"
              aria-label={open ? "Close navigation menu" : "Open navigation menu"}
              aria-expanded={open}
              aria-controls="mobile-nav-drawer"
              onClick={() => setOpen((prev) => !prev)}
              className="inline-flex size-9 cursor-pointer items-center justify-center rounded-full border border-[#13502D]/30 bg-[#EAF6ED] text-[#13502D] transition-colors hover:bg-[#DDF2E3] active:scale-95 focus-visible:ring-3 focus-visible:ring-[#15B54D]/50 focus-visible:outline-none md:hidden"
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 20 20"
                fill="none"
                aria-hidden="true"
              >
                {open ? (
                  <path
                    d="M5 5L15 15M15 5L5 15"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                  />
                ) : (
                  <path
                    d="M3.5 6H16.5M3.5 10H16.5M3.5 14H16.5"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                  />
                )}
              </svg>
            </button>
          </div>
        </div>

        {/* Mobile dropdown navigation drawer */}
        <AnimatePresence>
          {open ? (
            <motion.nav
              id="mobile-nav-drawer"
              aria-label="Mobile navigation"
              initial={{ opacity: 0, y: -8, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8, scale: 0.98 }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
              className="mt-2.5 flex flex-col gap-2 rounded-[22px] border-[1.5px] border-[#13502D] bg-[#FAFDFB]/98 p-4 shadow-[0_14px_32px_rgba(19,80,45,0.16)] backdrop-blur-md md:hidden"
            >
              <div className="flex flex-col gap-1">
                {NAV_LINKS.map((link) => (
                  <a
                    key={link.href}
                    href={link.href}
                    onClick={() => setOpen(false)}
                    className="rounded-[12px] px-3 py-2.5 text-sm font-medium text-[#13502D] transition-colors hover:bg-[#EAF6ED]"
                  >
                    {link.label}
                  </a>
                ))}
              </div>

              <div className="mt-1 flex flex-col gap-2 border-t border-[#D6E8DC] pt-3">
                {signedIn ? (
                  <Link
                    href="/dashboard"
                    onClick={() => setOpen(false)}
                    className="inline-flex h-10 w-full items-center justify-center rounded-full border border-[#13502D] bg-[#15B54D] text-sm font-semibold text-white"
                  >
                    Go to dashboard
                  </Link>
                ) : (
                  <>
                    <Link
                      href="/register"
                      onClick={() => setOpen(false)}
                      className="inline-flex h-10 w-full items-center justify-center rounded-full border border-[#13502D] bg-[#FFD926] text-sm font-semibold text-[#092414]"
                    >
                      Create free account
                    </Link>
                    <Link
                      href="/login"
                      onClick={() => setOpen(false)}
                      className="inline-flex h-10 w-full items-center justify-center rounded-full border border-[#13502D] bg-[#EAF6ED] text-sm font-semibold text-[#13502D]"
                    >
                      Sign in
                    </Link>
                  </>
                )}
              </div>
            </motion.nav>
          ) : null}
        </AnimatePresence>
      </div>
    </header>
  );
}
