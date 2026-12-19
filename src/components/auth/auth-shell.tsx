import type { ReactNode } from "react";

import { Brand } from "@/components/brand";
import { BackButton } from "@/components/landing/back-button";
import { Reveal } from "@/components/landing/motion-primitives";

type AuthShellProps = {
  title: string;
  description: string;
  children: ReactNode;
  footer?: ReactNode;
  /** Small uppercase label above the form title, e.g. "Sign in". */
  eyebrow?: string;
};

const PANEL_POINTS = [
  {
    title: "Your syllabus, organised",
    description: "notes, past papers and revision sets filtered to your level and subjects.",
  },
  {
    title: "Feedback that teaches",
    description: "see exactly where marks were lost, question by question.",
  },
  {
    title: "Private by default",
    description: "your notes and marks stay between you and your tutor — nothing is ever public.",
  },
];

/**
 * Split-screen authentication frame in the Root Square forest-green & mint palette.
 * Below `lg` the brand panel is dropped so mobile visitors go straight to the form.
 */
export function AuthShell({ title, description, children, footer, eyebrow }: AuthShellProps) {
  return (
    <div className="sr-light-surface relative flex min-h-svh flex-col bg-[#EAF6ED] text-[#092414] [--foreground:#092414] [--muted-foreground:#264D36] lg:flex-row">
      <aside className="relative hidden overflow-hidden border-r-[1.5px] border-[#0C361E] bg-[#13502D] p-11 text-white lg:flex lg:w-[46%] lg:flex-col lg:justify-between">
        <Brand inverted className="relative text-[1.55rem]" />

        <div className="relative max-w-md space-y-6">
          <div className="space-y-3">
            <p className="font-display text-[2.75rem] leading-[1.06] tracking-[0.01em] uppercase">
              A calmer way to revise.
            </p>
            <p className="text-[15px] leading-relaxed text-[#CBE9D4]">
              Structured sessions, organised material and feedback you can act on — all in one
              workspace.
            </p>
          </div>

          <ul className="space-y-3.5 text-sm leading-relaxed text-[#EAF6ED]">
            {PANEL_POINTS.map((point) => (
              <li key={point.title} className="flex items-start gap-2">
                <span aria-hidden="true" className="mt-0.5 shrink-0 text-[#FFD926]">
                  ↳
                </span>
                <span>
                  <strong className="font-semibold text-white">{point.title}</strong> —{" "}
                  <span className="text-[#CBE9D4]">{point.description}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>

        <p className="relative text-xs text-[#9FD1B1]">
          Built for students and the tutors who teach them.
        </p>
      </aside>

      <div className="relative flex flex-1 flex-col">
        <header className="flex items-center justify-between gap-3 px-4 pt-5 pb-2 sm:px-6 lg:px-10 lg:pt-6">
          <div className="lg:hidden">
            <Brand className="text-[1.4rem]" />
          </div>
          <BackButton fallbackHref="/" label="Back" className="lg:ml-0" />
        </header>

        <main className="flex flex-1 items-center justify-center px-4 py-8 sm:px-6 lg:px-10">
          <Reveal immediate className="w-full max-w-[430px] space-y-5">
            <div className="space-y-1.5">
              <p className="text-xs font-semibold tracking-[0.14em] text-[#15B54D] uppercase">
                {eyebrow ?? "Account"}
              </p>
              <h1 className="font-display text-[2.5rem] leading-[1.08] text-[#13502D]">
                {title}
              </h1>
              <p className="text-sm leading-relaxed text-[#264D36]">{description}</p>
            </div>

            <div className="rounded-[22px] border-[1.5px] border-[#165B33] bg-[#FAFDFB] p-6 shadow-[0_10px_24px_rgba(19,80,45,0.08)] sm:p-7">
              {children}
            </div>

            {footer ? (
              <div className="text-center text-sm text-[#264D36]">{footer}</div>
            ) : null}
          </Reveal>
        </main>
      </div>
    </div>
  );
}
