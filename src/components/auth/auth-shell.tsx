import { BookOpen, ClipboardCheck, GraduationCap, ShieldCheck } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

import { Brand } from "@/components/brand";
import { ThemeToggle } from "@/components/theme-toggle";

type AuthShellProps = {
  title: string;
  description: string;
  children: ReactNode;
  footer?: ReactNode;
  /** Small label above the form title on desktop, e.g. "Sign in". */
  eyebrow?: string;
};

/** Three benefits shown on the brand panel at `lg` and above. */
const PANEL_POINTS = [
  {
    icon: BookOpen,
    title: "Your syllabus, organised",
    description: "Notes, past papers and revision sets filtered to your level and subjects.",
  },
  {
    icon: ClipboardCheck,
    title: "Feedback that teaches",
    description: "See exactly where marks were lost, question by question.",
  },
  {
    icon: ShieldCheck,
    title: "Private by default",
    description: "Your notes and marks stay between you and your tutor — nothing is ever public.",
  },
];

/**
 * Split-screen authentication frame.
 *
 * Below `lg` the brand panel is dropped rather than stacked, so the form stays
 * the first thing a phone user sees. The panel's headline is a paragraph rather
 * than a heading so the page keeps a single `h1` — the form title.
 */
export function AuthShell({ title, description, children, footer, eyebrow }: AuthShellProps) {
  return (
    <div className="relative flex min-h-svh flex-col bg-sr-tint lg:flex-row lg:bg-background">
      <aside className="relative hidden overflow-hidden bg-primary p-10 text-primary-foreground lg:flex lg:w-[46%] lg:flex-col lg:justify-between">
        <div aria-hidden className="pointer-events-none absolute inset-0">
          <div className="absolute -right-24 -top-24 size-80 rounded-full bg-brand-gold/25 blur-3xl" />
          <div className="absolute -bottom-32 left-1/4 size-96 rounded-full bg-primary-foreground/10 blur-3xl" />
        </div>

        <Link
          href="/"
          className="relative inline-flex w-fit items-center gap-2 rounded-md font-heading text-base font-semibold tracking-tight focus-visible:ring-3 focus-visible:ring-primary-foreground/50 focus-visible:outline-none"
        >
          <span className="flex size-9 items-center justify-center rounded-xl bg-brand-gold/20 ring-1 ring-brand-gold/50">
            <GraduationCap className="size-5 text-brand-gold" aria-hidden />
          </span>
          Smart Revision
        </Link>

        <div className="relative max-w-sm space-y-6">
          <div className="space-y-3">
            <p className="font-heading text-3xl font-semibold tracking-tight text-balance">
              A calmer way to revise.
            </p>
            <p className="text-sm text-primary-foreground/80">
              Structured sessions, organised material and feedback you can act on — all in one
              workspace.
            </p>
          </div>

          <ul className="space-y-4">
            {PANEL_POINTS.map((point) => {
              const Icon = point.icon;

              return (
                <li key={point.title} className="flex items-start gap-3">
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary-foreground/10">
                    <Icon className="size-4" aria-hidden />
                  </span>
                  <span className="space-y-0.5">
                    <span className="block text-sm font-medium">{point.title}</span>
                    <span className="block text-xs text-primary-foreground/75">
                      {point.description}
                    </span>
                  </span>
                </li>
              );
            })}
          </ul>
        </div>

        <p className="relative text-xs text-primary-foreground/70">
          Built for students and the tutors who teach them.
        </p>
      </aside>

      <div className="relative flex flex-1 flex-col">
        <header className="flex items-center justify-between px-4 py-4 sm:px-6 lg:px-10">
          <div className="lg:hidden">
            <Brand />
          </div>
          <span className="hidden text-xs font-semibold tracking-[0.14em] text-muted-foreground uppercase lg:block">
            {eyebrow ?? "Account"}
          </span>
          <ThemeToggle />
        </header>

        <main className="flex flex-1 items-center justify-center px-4 pb-12 sm:px-6 lg:px-10">
          <div className="w-full max-w-md space-y-6">
            <div className="space-y-2">
              <h1 className="font-heading text-3xl font-semibold tracking-tight text-balance">
                {title}
              </h1>
              <p className="text-sm text-muted-foreground">{description}</p>
            </div>

            <div className="rounded-2xl border border-border bg-card p-6 shadow-sm ring-1 ring-foreground/5 sm:p-7">
              {children}
            </div>

            {footer ? (
              <div className="text-center text-sm text-muted-foreground">{footer}</div>
            ) : null}
          </div>
        </main>
      </div>
    </div>
  );
}

