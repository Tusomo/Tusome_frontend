import {
  ArrowRight,
  BookOpen,
  Brain,
  Calculator,
  Check,
  ClipboardCheck,
  Cloud,
  FileText,
  FlaskConical,
  GraduationCap,
  LineChart,
  ShieldCheck,
  Sparkles,
  Target,
  TrendingUp,
  Users,
} from "lucide-react";
import type { Metadata } from "next";

import { Brand } from "@/components/brand";
import { ThemeToggle } from "@/components/theme-toggle";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

import {
  SessionCtaActions,
  SessionHeaderActions,
  SessionHeroActions,
  SessionProvider,
} from "./home-session-actions";

const NAV_LINKS = [
  { href: "#features", label: "Features" },
  { href: "#how-it-works", label: "How it works" },
  { href: "#audiences", label: "Students & tutors" },
];

const HERO_POINTS = [
  "Packs built around your level",
  "Past papers and marked feedback",
  "Private by default",
];

const FEATURES = [
  {
    icon: Brain,
    title: "Structured revision",
    description:
      "Plan sessions around the topics you actually need to revisit instead of re-reading everything.",
    tile: "bg-primary/10 text-primary",
  },
  {
    icon: LineChart,
    title: "Progress you can see",
    description:
      "Streaks, session history and topic confidence live on one dashboard, so nothing slips quietly.",
    tile: "bg-sr-purple/10 text-sr-purple",
  },
  {
    icon: FileText,
    title: "Past papers, organised",
    description:
      "Filter papers by level, subject and year, then preview or download the one you need in seconds.",
    tile: "bg-sr-green/10 text-sr-green",
  },
  {
    icon: ClipboardCheck,
    title: "Marked feedback",
    description:
      "Hand in work and read feedback question by question, not just a total you cannot act on.",
    tile: "bg-sr-orange/15 text-sr-orange",
  },
  {
    icon: ShieldCheck,
    title: "Your work stays yours",
    description:
      "Your notes and marks are visible only to you and your tutor, and one account signs in on one device at a time.",
    tile: "bg-brand-gold/20 text-brand-ink",
  },
  {
    icon: Cloud,
    title: "Fast wherever you revise",
    description:
      "Resources stream from object storage at the edge, so large PDFs open on a phone just as quickly.",
    tile: "bg-sr-pink/15 text-sr-pink",
  },
];

const STEPS = [
  {
    icon: Target,
    title: "Tell us your level",
    description:
      "Pick your class level and the subjects you revise. From then on, everything is filtered to your syllabus.",
  },
  {
    icon: BookOpen,
    title: "Study what matters",
    description:
      "Open notes, papers and revision sets, bookmark what you want to return to and start a focused session.",
  },
  {
    icon: TrendingUp,
    title: "Watch it stick",
    description:
      "Sessions, confidence and marked feedback feed your dashboard so you always know what to revisit.",
  },
];

const AUDIENCES = [
  {
    icon: GraduationCap,
    title: "For students",
    description: "Everything you need for the next paper, without hunting through folders.",
    tile: "bg-primary/10 text-primary",
    points: [
      "A library filtered to your level and subjects",
      "Past papers with instant previews",
      "Bookmarks and session history in one place",
      "Marked work with per-question feedback",
    ],
  },
  {
    icon: Users,
    title: "For tutors",
    description: "Publish, assess and follow up from the same workspace your students use.",
    tile: "bg-sr-purple/10 text-sr-purple",
    points: [
      "Publish resources to the classes you teach",
      "Set assessments and mark submissions",
      "Follow class and student progress",
      "Offer packages that fit your timetable",
    ],
  },
];

const PREVIEW_TASKS = [
  {
    subject: "Mathematics",
    topic: "Quadratics · practice set",
    icon: Calculator,
    tile: "bg-primary/10 text-primary",
    done: true,
  },
  {
    subject: "Physics",
    topic: "Waves · past paper",
    icon: FlaskConical,
    tile: "bg-sr-green/10 text-sr-green",
    done: false,
  },
  {
    subject: "English",
    topic: "Comprehension · marked feedback",
    icon: BookOpen,
    tile: "bg-sr-purple/10 text-sr-purple",
    done: false,
  },
];

export const metadata: Metadata = {
  title: "Smart Revision · Revise smarter",
  description:
    "Structured revision sessions, past papers, marked feedback and progress tracking in one workspace for students and tutors.",
};

/**
 * The marketing page is fully static: no server component on this route reads
 * the auth cookies. `SessionProvider` resolves the signed-in state in the
 * browser against `/api/auth/session`, so `/` prerenders without a
 * cookie-reading Suspense hole (see `next.config.ts` and `docs/ARCHITECTURE.md`).
 */
export default function HomePage() {
  return (
    <SessionProvider>
      <div className="flex min-h-svh flex-col bg-background">
        <SiteHeader />

        <main className="flex-1">
          <HeroSection />
          <FeatureSection />
          <HowItWorksSection />
          <AudienceSection />
          <ClosingCta />
        </main>

        <SiteFooter />
      </div>
    </SessionProvider>
  );
}

function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-border/60 bg-background/80 backdrop-blur supports-[backdrop-filter]:bg-background/70">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <Brand />

        <nav aria-label="Primary" className="hidden items-center gap-1 md:flex">
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="rounded-md px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
            >
              {link.label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <ThemeToggle />
          <SessionHeaderActions />
        </div>
      </div>
    </header>
  );
}

function HeroSection() {
  return (
    <section className="relative overflow-hidden border-b border-border/60 bg-sr-tint">
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <div className="absolute -top-32 left-1/2 size-[38rem] -translate-x-1/2 rounded-full bg-primary/10 blur-3xl" />
        <div className="absolute -right-24 top-24 size-72 rounded-full bg-brand-gold/20 blur-3xl" />
      </div>

      <div className="relative mx-auto grid w-full max-w-6xl items-center gap-12 px-4 py-16 sm:px-6 lg:grid-cols-[1.05fr_0.95fr] lg:py-24">
        <div className="flex max-w-xl flex-col items-start gap-5">
          <Badge
            variant="outline"
            className="gap-1.5 border-primary/20 bg-background/70 py-1 text-primary"
          >
            <Sparkles className="size-3" aria-hidden />
            Revision that meets you where you are
          </Badge>

          <h1 className="font-heading text-4xl font-semibold tracking-tight text-balance sm:text-5xl lg:text-6xl">
            Revise smarter, <span className="text-primary">not longer.</span>
          </h1>

          <p className="text-base text-pretty text-muted-foreground sm:text-lg">
            Smart Revision keeps your study sessions focused: the right notes, the right past
            papers and the feedback that tells you what to work on next — all in one workspace.
          </p>

          <SessionHeroActions />

          <ul className="flex flex-col gap-2 pt-2 sm:flex-row sm:flex-wrap sm:gap-x-5">
            {HERO_POINTS.map((point) => (
              <li
                key={point}
                className="flex items-center gap-2 text-sm text-muted-foreground"
              >
                <Check className="size-4 text-primary" aria-hidden />
                {point}
              </li>
            ))}
          </ul>
        </div>

        <PreviewPanel />
      </div>
    </section>
  );
}


function PreviewPanel() {
  return (
    <div className="relative mx-auto w-full max-w-md lg:max-w-none">
      <div
        aria-hidden
        className="absolute -inset-4 rounded-[2.5rem] bg-gradient-to-tr from-primary/15 via-transparent to-brand-gold/25 blur-2xl"
      />

      <div className="relative overflow-hidden rounded-3xl border border-border bg-card shadow-sm">
        <div className="flex items-center justify-between gap-3 border-b border-border/60 bg-muted/40 px-4 py-3">
          <span className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
            <span className="flex items-center gap-1" aria-hidden>
              <span className="size-2 rounded-full bg-destructive/50" />
              <span className="size-2 rounded-full bg-brand-gold/70" />
              <span className="size-2 rounded-full bg-sr-green/60" />
            </span>
            Study plan
          </span>
          <Badge variant="outline" className="gap-1 text-xs text-muted-foreground">
            <Sparkles className="size-3" aria-hidden />
            Product preview
          </Badge>
        </div>

        <div className="space-y-4 p-4 sm:p-5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
                Today
              </p>
              <p className="font-heading text-base font-semibold">Your revision plan</p>
            </div>
            <span className="flex size-10 items-center justify-center rounded-2xl bg-brand-gold/20 text-brand-ink ring-1 ring-brand-gold/40">
              <Target className="size-5" aria-hidden />
            </span>
          </div>

          <ul className="space-y-2">
            {PREVIEW_TASKS.map((task) => {
              const Icon = task.icon;

              return (
                <li
                  key={task.subject}
                  className="flex items-center gap-3 rounded-xl border border-border/70 bg-background/60 p-3"
                >
                  <span
                    className={cn(
                      "flex size-8 shrink-0 items-center justify-center rounded-lg",
                      task.tile,
                    )}
                  >
                    <Icon className="size-4" aria-hidden />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium">{task.subject}</span>
                    <span className="block truncate text-xs text-muted-foreground">
                      {task.topic}
                    </span>
                  </span>
                  <span
                    aria-hidden
                    className={cn(
                      "flex size-5 shrink-0 items-center justify-center rounded-full border",
                      task.done ? "border-primary bg-primary" : "border-border",
                    )}
                  >
                    {task.done ? (
                      <Check className="size-3 text-primary-foreground" />
                    ) : null}
                  </span>
                </li>
              );
            })}
          </ul>

          <div className="grid grid-cols-2 gap-2">
            <div className="rounded-xl border border-border/70 bg-sr-purple/10 p-3">
              <FileText className="size-4 text-sr-purple" aria-hidden />
              <p className="mt-2 text-xs font-medium">Past papers</p>
              <p className="text-xs text-muted-foreground">Preview or download</p>
            </div>
            <div className="rounded-xl border border-border/70 bg-sr-green/10 p-3">
              <ClipboardCheck className="size-4 text-sr-green" aria-hidden />
              <p className="mt-2 text-xs font-medium">Marked feedback</p>
              <p className="text-xs text-muted-foreground">Question by question</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function FeatureSection() {
  return (
    <section id="features" className="scroll-mt-20 border-b border-border/60">
      <div className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
        <div className="max-w-2xl space-y-3">
          <p className="text-xs font-semibold tracking-[0.14em] text-primary uppercase">
            Built for real revision
          </p>
          <h2 className="font-heading text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
            Everything you need, without the clutter
          </h2>
          <p className="text-muted-foreground">
            One workspace for material, practice and feedback — with the boring administration
            kept out of the way.
          </p>
        </div>

        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((feature) => {
            const Icon = feature.icon;

            return (
              <div
                key={feature.title}
                className="group rounded-2xl border border-border bg-card p-5 transition-colors hover:border-primary/30"
              >
                <span
                  className={cn(
                    "flex size-10 items-center justify-center rounded-xl",
                    feature.tile,
                  )}
                >
                  <Icon className="size-5" aria-hidden />
                </span>
                <h3 className="mt-4 font-heading text-base font-semibold">{feature.title}</h3>
                <p className="mt-1.5 text-sm text-muted-foreground">{feature.description}</p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}


function HowItWorksSection() {
  return (
    <section id="how-it-works" className="scroll-mt-20 border-b border-border/60 bg-sr-tint">
      <div className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
        <div className="max-w-2xl space-y-3">
          <p className="text-xs font-semibold tracking-[0.14em] text-primary uppercase">
            How it works
          </p>
          <h2 className="font-heading text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
            Three steps to a calmer study week
          </h2>
        </div>

        <ol className="mt-10 grid gap-4 md:grid-cols-3">
          {STEPS.map((step, index) => {
            const Icon = step.icon;

            return (
              <li
                key={step.title}
                className="relative rounded-2xl border border-border bg-card p-5"
              >
                <div className="flex items-center gap-3">
                  <span className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <Icon className="size-5" aria-hidden />
                  </span>
                  <span className="font-heading text-sm font-semibold text-muted-foreground">
                    Step {index + 1}
                  </span>
                </div>
                <h3 className="mt-4 font-heading text-lg font-semibold">{step.title}</h3>
                <p className="mt-1.5 text-sm text-muted-foreground">{step.description}</p>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}

function AudienceSection() {
  return (
    <section id="audiences" className="scroll-mt-20 border-b border-border/60">
      <div className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
        <div className="grid gap-4 lg:grid-cols-2">
          {AUDIENCES.map((audience) => {
            const Icon = audience.icon;

            return (
              <div
                key={audience.title}
                className="rounded-3xl border border-border bg-card p-6 sm:p-8"
              >
                <span
                  className={cn(
                    "flex size-12 items-center justify-center rounded-2xl",
                    audience.tile,
                  )}
                >
                  <Icon className="size-6" aria-hidden />
                </span>
                <h2 className="mt-5 font-heading text-2xl font-semibold tracking-tight">
                  {audience.title}
                </h2>
                <p className="mt-2 text-sm text-muted-foreground">{audience.description}</p>
                <ul className="mt-5 space-y-2.5">
                  {audience.points.map((point) => (
                    <li key={point} className="flex items-start gap-2.5 text-sm">
                      <Check className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function ClosingCta() {
  return (
    <section className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
      <div className="relative overflow-hidden rounded-3xl bg-primary px-6 py-12 text-primary-foreground sm:px-12 sm:py-14">
        <div aria-hidden className="pointer-events-none absolute inset-0">
          <div className="absolute -right-16 -top-16 size-64 rounded-full bg-brand-gold/25 blur-3xl" />
          <div className="absolute -bottom-24 left-1/3 size-64 rounded-full bg-primary-foreground/10 blur-3xl" />
        </div>

        <div className="relative flex flex-col items-start gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-xl space-y-2">
            <h2 className="font-heading text-2xl font-semibold tracking-tight text-balance sm:text-3xl">
              Start your first session today
            </h2>
            <p className="text-sm text-primary-foreground/80 sm:text-base">
              Create an account, pick your subjects and your revision library is ready. Add a
              package whenever you want more.
            </p>
          </div>
          <SessionCtaActions />
        </div>
      </div>
    </section>
  );
}

function SiteFooter() {
  return (
    <footer className="border-t border-border/60">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-4 px-4 py-8 sm:px-6 md:flex-row md:items-center md:justify-between">
        <div className="space-y-1">
          <Brand />
          <p className="text-xs text-muted-foreground">
            Structured revision for students and the tutors who teach them.
          </p>
        </div>

        <nav aria-label="Footer" className="flex flex-wrap items-center gap-4 text-xs">
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="rounded-md text-muted-foreground transition-colors hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
            >
              {link.label}
            </a>
          ))}
          <a
            href="/login"
            className="rounded-md text-muted-foreground transition-colors hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
          >
            Sign in
          </a>
          <a
            href="/register"
            className="rounded-md font-medium text-primary transition-colors hover:text-primary/80 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
          >
            Get started
            <ArrowRight className="ml-1 inline size-3" aria-hidden />
          </a>
        </nav>
      </div>
    </footer>
  );
}

