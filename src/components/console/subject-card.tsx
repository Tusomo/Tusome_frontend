import {
  ArrowRight,
  BookOpen,
  Calculator,
  Cpu,
  FlaskConical,
  Globe,
  GraduationCap,
  Landmark,
  Languages,
  Palette,
} from "lucide-react";
import Link from "next/link";

import { ProgressBar, type ProgressTone } from "@/components/console/progress-bar";
import { cn } from "@/lib/utils";

const TONES: {
  tile: string;
  bar: ProgressTone;
  ring: string;
}[] = [
  { tile: "bg-primary/10 text-primary", bar: "primary", ring: "hover:ring-primary/30" },
  { tile: "bg-sr-purple/10 text-sr-purple", bar: "purple", ring: "hover:ring-sr-purple/35" },
  { tile: "bg-sr-green/10 text-sr-green", bar: "green", ring: "hover:ring-sr-green/35" },
  { tile: "bg-sr-orange/15 text-sr-orange", bar: "orange", ring: "hover:ring-sr-orange/35" },
  { tile: "bg-sr-pink/15 text-sr-pink", bar: "pink", ring: "hover:ring-sr-pink/40" },
  { tile: "bg-brand-gold/20 text-brand-ink", bar: "gold", ring: "hover:ring-brand-gold/40" },
];

const SUBJECT_ICONS = {
  math: Calculator,
  science: FlaskConical,
  language: Languages,
  humanities: Landmark,
  computing: Cpu,
  arts: Palette,
  global: Globe,
  reading: BookOpen,
  general: GraduationCap,
} as const;

export type SubjectCategory = keyof typeof SUBJECT_ICONS;

/** Best-effort category per subject name; `general` is the honest fallback. */
export function subjectCategory(name: string): SubjectCategory {
  const value = name.toLowerCase();
  if (/(math|algebra|geometry|calculus|statistic)/.test(value)) return "math";
  if (/(phys|chem|biolog|science|agricultur)/.test(value)) return "science";
  if (/(english|literature|reading|language)/.test(value)) return "language";
  if (/(history|geography|social|civic|religious)/.test(value)) return "humanities";
  if (/(computer|ict|technolog|programming|computing)/.test(value)) return "computing";
  if (/(art|music|design|drama)/.test(value)) return "arts";
  if (/(environment|global|world)/.test(value)) return "global";
  if (/(book|library|revision)/.test(value)) return "reading";
  return "general";
}

type SubjectCardProps = {
  subject: { id: string; name: string };
  /** Rotation index so sibling cards land on different palette colours. */
  index?: number;
  /**
   * Average score for this subject when the API reports one. `null` keeps the
   * card honest with "No attempts yet" instead of a fake progress bar.
   */
  progress?: number | null;
  /** Defaults to browsing resources filtered to the subject name. */
  href?: string;
  className?: string;
};

/**
 * Colour-cycled study card for one enrolled subject.
 *
 * The browse route filters on subject name through `?search=`, so the deep link
 * lands on genuinely relevant material without adding a new API contract.
 */
export function SubjectCard({
  subject,
  index = 0,
  progress = null,
  href,
  className,
}: SubjectCardProps) {
  const tone = TONES[index % TONES.length];
  const Icon = SUBJECT_ICONS[subjectCategory(subject.name)];
  const link = href ?? `/student/resources?search=${encodeURIComponent(subject.name)}`;
  const hasProgress = progress !== null && Number.isFinite(progress);

  return (
    <Link
      href={link}
      className={cn(
        "group flex h-full flex-col rounded-2xl bg-card p-4 ring-1 ring-foreground/10 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-sm focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none motion-reduce:hover:translate-y-0",
        tone.ring,
        className,
      )}
    >
      <span className={cn("flex size-10 items-center justify-center rounded-xl", tone.tile)}>
        <Icon className="size-5" aria-hidden />
      </span>
      <h3 className="mt-3 line-clamp-2 font-heading text-sm font-semibold leading-snug">
        {subject.name}
      </h3>
      <p className="mt-1 text-xs text-muted-foreground">
        {hasProgress ? "Average score so far" : "No attempts yet"}
      </p>
      <div className="mt-3">
        {hasProgress ? (
          <ProgressBar
            value={progress as number}
            ariaLabel={`${subject.name} average score`}
            tone={tone.bar}
          />
        ) : (
          <div
            aria-hidden
            className="h-2 w-full rounded-full border border-dashed border-border"
          />
        )}
      </div>
      <span className="mt-auto inline-flex items-center gap-1 pt-3 text-xs font-medium text-primary">
        Study this subject
        <ArrowRight
          className="size-3.5 transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none"
          aria-hidden
        />
      </span>
    </Link>
  );
}
