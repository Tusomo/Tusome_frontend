import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";

import { Brand } from "@/components/brand";
import { HandwrittenUnderline } from "@/components/landing/handwritten-underline";
import {
  AnimatedMeadowTree,
  GrassToSoilTransition,
} from "@/components/landing/meadow-footer-scene";
import { InteractiveCard, Reveal, TactilePill } from "@/components/landing/motion-primitives";
import { RotatingRibbon } from "@/components/landing/rotating-ribbon";
import { SiteHeader } from "@/components/landing/site-header";

import {
  SessionCtaActions,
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

const PRIMARY_FEATURES = [
  {
    tag: "01 · Focus",
    title: "Structured revision",
    description:
      "Plan sessions around the topics you actually need to revisit instead of re-reading everything.",
    tilt: -2,
    surface: "bg-[#183B29]",
  },
  {
    tag: "02 · Exam-ready",
    title: "Past papers, organised",
    description:
      "Filter papers by level, subject and year, then preview or download the one you need in seconds.",
    tilt: 0,
    surface: "bg-[#13502D]",
  },
  {
    tag: "03 · Clarity",
    title: "Marked feedback",
    description:
      "Hand in work and read feedback question by question, not just a total you cannot act on.",
    tilt: 2,
    surface: "bg-[#183B29]",
  },
];

const SECONDARY_FEATURES = [
  {
    title: "Progress you can see",
    description:
      "Streaks, session history and topic confidence live on one dashboard, so nothing slips quietly.",
  },
  {
    title: "Your work stays yours",
    description:
      "Your notes and marks are visible only to you and your tutor, and one account signs in on one device at a time.",
  },
  {
    title: "Fast wherever you revise",
    description:
      "Resources stream from object storage at the edge, so large PDFs open on a phone just as quickly.",
  },
];

const STEPS = [
  {
    number: "1",
    label: "Step 1",
    title: "Tell us your level",
    description:
      "Pick your class level and the subjects you revise. From then on, everything is filtered to your syllabus.",
  },
  {
    number: "2",
    label: "Step 2",
    title: "Study what matters",
    description:
      "Open notes, papers and revision sets, bookmark what you want to return to and start a focused session.",
  },
  {
    number: "3",
    label: "Step 3",
    title: "Watch it stick",
    description:
      "Sessions, confidence and marked feedback feed your dashboard so you always know what to revisit.",
  },
];

const AUDIENCES = [
  {
    id: "students",
    title: "For students",
    description: "Everything you need for the next paper, without hunting through folders.",
    featured: true,
    points: [
      "A library filtered to your level and subjects",
      "Past papers with instant previews",
      "Bookmarks and session history in one place",
      "Marked work with per-question feedback",
    ],
  },
  {
    id: "tutors",
    title: "For tutors",
    description: "Publish, assess and follow up from the same workspace your students use.",
    featured: false,
    points: [
      "Publish resources to the classes you teach",
      "Set assessments and mark submissions",
      "Follow class and student progress",
      "Offer packages that fit your timetable",
    ],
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
 * browser against `/api/auth/session`.
 */
export default function HomePage() {
  return (
    <SessionProvider>
      <div className="flex min-h-svh flex-col bg-[#EAF6ED] text-[#092414]">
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

function HeroSection() {
  return (
    <div className="flex w-full flex-col">
      <section className="relative isolate flex min-h-[calc(100svh-46px)] items-center overflow-hidden pt-24 pb-16 sm:pt-28 sm:pb-20 lg:min-h-[calc(100svh-46px)] lg:pt-28 lg:pb-16">
        {/* Full-bleed park illustration */}
        <Image
          src="/images/hero-park-cat.jpg"
          alt="Student sketching revision notes beneath a park tree"
          fill
          priority
          unoptimized
          sizes="100vw"
          className="z-0 object-cover object-[76%_bottom] sm:object-[66%_bottom] lg:object-center"
        />

        {/* Soft frosted sky-blue scrim behind the text area so copy stays ultra-legible while keeping the cat sharp */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-[1] bg-gradient-to-b from-[#A2E0FC]/92 via-[#BAE8FD]/82 via-55% to-transparent md:hidden"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 z-[1] hidden w-[64%] bg-gradient-to-r from-[#A2E0FC]/88 via-[#BAE8FD]/68 via-68% to-transparent backdrop-blur-[5px] [mask-image:linear-gradient(to_right,black_62%,transparent_100%)] md:block lg:w-[58%]"
        />

        <div className="relative z-10 mx-auto w-full max-w-[1080px] px-4 sm:px-6">
          <Reveal immediate className="flex max-w-[540px] flex-col items-start gap-4 sm:gap-5">
            <p className="text-xs font-bold tracking-[0.13em] text-[#092414] uppercase sm:text-[13px]">
              Revision that meets you where you are
            </p>

            <h1 className="font-display text-[2.75rem] leading-[1.02] tracking-[0.01em] text-[#092414] uppercase sm:text-[3.5rem] lg:text-[4.25rem]">
              Revise smarter,
              <br />
              not longer.
            </h1>

            <HandwrittenUnderline color="#092414" className="-mt-1 w-52 sm:w-60" />

            <p className="max-w-[490px] text-[15px] leading-[1.5] font-medium text-[#092414] sm:text-lg lg:text-[1.18rem]">
              Smart Revision keeps your study sessions focused: the right notes, the right past
              papers and the feedback that tells you what to work on next — all in one workspace.
            </p>

            <SessionHeroActions />
          </Reveal>
        </div>
      </section>

      <RotatingRibbon items={HERO_POINTS} />
    </div>
  );
}

function FeatureSection() {
  return (
    <section
      id="features"
      className="scroll-mt-24 bg-[#EAF6ED] px-4 py-16 sm:px-6 sm:py-20 lg:py-24"
    >
      <div className="mx-auto w-full max-w-[1080px] space-y-10 sm:space-y-12">
        <Reveal className="mx-auto flex max-w-[720px] flex-col items-center gap-3 text-center">
          <p className="text-xs font-semibold tracking-[0.14em] text-[#15B54D] uppercase">
            Built for real revision
          </p>
          <h2 className="font-display text-4xl leading-[1.08] tracking-[0.01em] text-[#13502D] uppercase sm:text-[2.75rem]">
            Everything you need, without the clutter.
          </h2>
          <HandwrittenUnderline centered />
          <p className="max-w-xl text-base leading-relaxed text-[#264D36]">
            One workspace for material, practice and feedback — with the boring administration
            kept out of the way.
          </p>
        </Reveal>

        {/* Signature Root Square 3-card tilted showcase */}
        <div className="grid gap-5 md:grid-cols-3 lg:gap-6">
          {PRIMARY_FEATURES.map((feature, index) => (
            <InteractiveCard
              key={feature.title}
              tilt={feature.tilt}
              delay={index * 0.08}
              className={`flex min-h-[220px] flex-col justify-between gap-6 rounded-[22px] border-[1.5px] border-[#0C361E] p-6 text-white shadow-[0_14px_28px_rgba(19,80,45,0.16)] max-md:!rotate-0 ${feature.surface}`}
            >
              <span className="inline-flex w-fit items-center rounded-full border border-white/25 bg-white/12 px-3 py-1 text-xs font-medium text-[#EAF6ED]">
                {feature.tag}
              </span>
              <div className="space-y-2">
                <h3 className="font-display text-[1.75rem] leading-[1.1] text-white">
                  {feature.title}
                </h3>
                <p className="text-sm leading-relaxed text-[#CBE9D4]">{feature.description}</p>
              </div>
            </InteractiveCard>
          ))}
        </div>

        {/* Secondary 3 mint cards */}
        <div className="grid gap-4 md:grid-cols-3">
          {SECONDARY_FEATURES.map((feature, index) => (
            <InteractiveCard
              key={feature.title}
              delay={index * 0.06}
              className="flex flex-col gap-2 rounded-[20px] border border-[#2D7A4D] bg-[#DDF2E3] p-5 transition-colors hover:bg-[#D1EDD9]"
            >
              <h3 className="font-display text-[1.6rem] leading-[1.15] text-[#13502D]">
                {feature.title}
              </h3>
              <p className="text-sm leading-relaxed text-[#264D36]">{feature.description}</p>
            </InteractiveCard>
          ))}
        </div>
      </div>
    </section>
  );
}

function HowItWorksSection() {
  return (
    <section
      id="how-it-works"
      className="scroll-mt-24 bg-[#EAF6ED] px-4 py-14 sm:px-6 sm:py-20"
    >
      <div className="mx-auto w-full max-w-[1080px] space-y-8">
        <Reveal className="flex flex-col items-start gap-2.5">
          <p className="text-xs font-semibold tracking-[0.14em] text-[#15B54D] uppercase">
            How it works
          </p>
          <h2 className="font-display text-4xl leading-[1.08] tracking-[0.01em] text-[#13502D] uppercase sm:text-[2.75rem]">
            Three steps to a calmer study week
          </h2>
          <HandwrittenUnderline />
        </Reveal>

        <ol className="grid gap-5 md:grid-cols-3">
          {STEPS.map((step, index) => (
            <li key={step.title}>
              <InteractiveCard
                delay={index * 0.08}
                className="flex h-full flex-col gap-3 rounded-[22px] border border-[#2D7A4D] bg-[#DDF2E3] p-6 transition-colors hover:bg-[#D1EDD9]"
              >
                <div className="flex items-center gap-2.5">
                  <span className="flex size-7 shrink-0 items-center justify-center rounded-full border border-[#13502D] bg-[#15B54D] text-xs font-bold text-white">
                    {step.number}
                  </span>
                  <span className="text-xs font-semibold tracking-wide text-[#13502D]">
                    {step.label}
                  </span>
                </div>
                <h3 className="font-display text-[1.65rem] leading-[1.15] text-[#13502D]">
                  {step.title}
                </h3>
                <p className="text-sm leading-relaxed text-[#264D36]">{step.description}</p>
              </InteractiveCard>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

function AudienceSection() {
  return (
    <section
      id="audiences"
      className="scroll-mt-24 bg-[#EAF6ED] px-4 py-14 sm:px-6 sm:py-20"
    >
      <div className="mx-auto w-full max-w-[1080px] space-y-8 sm:space-y-10">
        <Reveal className="flex flex-col items-center gap-2.5 text-center">
          <h2 className="font-display text-4xl leading-[1.08] tracking-[0.01em] text-[#13502D] uppercase sm:text-[2.75rem]">
            Built for students &amp; tutors
          </h2>
          <HandwrittenUnderline centered />
        </Reveal>

        <div className="grid gap-6 md:grid-cols-2">
          {AUDIENCES.map((audience, index) => (
            <InteractiveCard
              key={audience.id}
              delay={index * 0.08}
              className={
                audience.featured
                  ? "flex flex-col gap-4 rounded-[24px] border-[1.5px] border-[#13502D] bg-[#15B54D] p-7 text-white shadow-[0_10px_24px_rgba(19,80,45,0.12)]"
                  : "flex flex-col gap-4 rounded-[24px] border-[1.5px] border-[#13502D] bg-[#DDF2E3] p-7 text-[#13502D]"
              }
            >
              <h3 className="font-display text-[2rem] leading-[1.1]">{audience.title}</h3>
              <p
                className={
                  audience.featured
                    ? "text-[15px] leading-relaxed text-[#EAF6ED]"
                    : "text-[15px] leading-relaxed text-[#264D36]"
                }
              >
                {audience.description}
              </p>
              <ul className="space-y-2.5 pt-1 text-sm font-medium">
                {audience.points.map((point) => (
                  <li key={point} className="flex items-start gap-2">
                    <span aria-hidden="true" className="shrink-0">
                      ↳
                    </span>
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
            </InteractiveCard>
          ))}
        </div>
      </div>
    </section>
  );
}

function ClosingCta() {
  return (
    <section className="relative overflow-x-clip bg-[#EAF6ED] px-4 pt-16 pb-10 sm:px-6 sm:pt-20 sm:pb-12 lg:pt-24 lg:pb-14">
      <div className="relative mx-auto flex w-full max-w-[1080px] flex-col items-start justify-between gap-8 md:flex-row md:items-end">
        <Reveal className="relative z-10 flex max-w-[560px] flex-col items-start gap-4 pb-2 md:pb-6">
          <h2 className="font-display text-4xl leading-[1.08] tracking-[0.01em] text-[#13502D] uppercase sm:text-[2.75rem]">
            Start your first session today
          </h2>
          <HandwrittenUnderline />
          <p className="max-w-xl text-base leading-relaxed text-[#264D36]">
            Create an account, pick your subjects and your revision library is ready. Add a package
            whenever you want more.
          </p>
          <SessionCtaActions />
        </Reveal>

        {/* Animated tree rooted directly into the meadow grass below */}
        <div className="relative z-20 -mb-16 ml-auto w-[240px] shrink-0 sm:-mb-20 sm:w-[300px] lg:-mb-[88px] lg:w-[350px]">
          <AnimatedMeadowTree className="h-auto w-full" />
        </div>
      </div>
    </section>
  );
}

function SiteFooter() {
  return (
    <div className="w-full bg-[#EAF6ED]">
      {/* Animated grass blades transitioning into layered soil strata */}
      <GrassToSoilTransition />

      <footer className="relative overflow-hidden bg-gradient-to-b from-[#A9501A] via-[#9E4917] to-[#8C3F12] px-4 py-9 text-white sm:px-6 sm:py-10">
        {/* Subtle organic soil texture speckles */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-20"
          style={{
            backgroundImage:
              "radial-gradient(rgba(54,22,4,0.45) 1.2px, transparent 1.2px), radial-gradient(rgba(255,214,170,0.28) 1px, transparent 1px)",
            backgroundSize: "34px 34px, 52px 52px",
            backgroundPosition: "0 0, 17px 21px",
          }}
        />

        <div className="relative z-10 mx-auto flex w-full max-w-[1080px] flex-col gap-6">
          <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
            <div className="space-y-1.5">
              <Brand inverted className="text-[1.6rem]" />
              <p className="text-[13px] text-white/85">
                Structured revision for students and the tutors who teach them.
              </p>
            </div>

            <nav aria-label="Footer" className="flex flex-wrap items-center gap-x-5 gap-y-2 text-[13px] font-medium">
              {NAV_LINKS.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  className="rounded-md text-white/95 transition-opacity hover:opacity-80 focus-visible:ring-3 focus-visible:ring-white/50 focus-visible:outline-none"
                >
                  {link.label}
                </a>
              ))}
              <Link
                href="/login"
                className="rounded-md text-white/95 transition-opacity hover:opacity-80 focus-visible:ring-3 focus-visible:ring-white/50 focus-visible:outline-none"
              >
                Sign in
              </Link>
            </nav>

            <TactilePill>
              <Link
                href="/register"
                className="inline-flex items-center justify-center rounded-full border border-[#13502D] bg-white px-5 py-2.5 text-sm font-semibold text-[#13502D] transition-colors hover:bg-[#EAF6ED] focus-visible:ring-3 focus-visible:ring-white/60 focus-visible:outline-none"
              >
                Get started
              </Link>
            </TactilePill>
          </div>

          <div className="flex flex-col items-start justify-between gap-3 border-t border-white/25 pt-5 text-xs text-white/85 sm:flex-row sm:items-center">
            <p>© {new Date().getFullYear()} Smart Revision. All rights reserved.</p>
            <div className="flex flex-wrap items-center gap-5 font-medium text-white">
              <Link
                href="/terms"
                className="transition-opacity hover:underline hover:opacity-90 focus-visible:ring-3 focus-visible:ring-white/50 focus-visible:outline-none"
              >
                Terms of Service
              </Link>
              <Link
                href="/privacy"
                className="transition-opacity hover:underline hover:opacity-90 focus-visible:ring-3 focus-visible:ring-white/50 focus-visible:outline-none"
              >
                Privacy Policy
              </Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
