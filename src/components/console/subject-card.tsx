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

import { ProgressBar } from "@/components/console/progress-bar";
import { cn } from "@/lib/utils";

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
  index?: number;
  progress?: number | null;
  href?: string;
  className?: string;
};

/**
 * Clean W3Schools-style study card for one enrolled subject:
 * standalone dark icon (no background box), Neucha title, and green progress bar.
 */
export function SubjectCard({
  subject,
  progress = null,
  href,
  className,
}: SubjectCardProps) {
  const Icon = SUBJECT_ICONS[subjectCategory(subject.name)];
  const link = href ?? `/student/resources?search=${encodeURIComponent(subject.name)}`;
  const hasProgress = progress !== null && Number.isFinite(progress);

  return (
    <Link
      href={link}
      className={cn(
        "group flex h-full flex-col rounded-xl border border-border bg-card p-4 transition-all duration-200 hover:-translate-y-0.5 hover:border-[#15B54D]/60 hover:shadow-sm focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none motion-reduce:hover:translate-y-0",
        className,
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <Icon
          className="size-5 text-foreground transition-colors group-hover:text-[#15B54D]"
          strokeWidth={1.75}
          aria-hidden
        />
        <ArrowRight
          className="size-4 text-muted-foreground/50 transition-transform group-hover:translate-x-0.5 group-hover:text-[#15B54D]"
          strokeWidth={1.75}
          aria-hidden
        />
      </div>

      <p className="mt-3 font-display text-xl leading-snug text-foreground">{subject.name}</p>

      <div className="mt-auto space-y-1.5 pt-4">
        {hasProgress ? (
          <>
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Average score</span>
              <span className="font-semibold text-foreground tabular-nums">
                {Math.round(progress)}%
              </span>
            </div>
            <ProgressBar value={progress} tone="green" label={`${subject.name} progress`} />
          </>
        ) : (
          <p className="text-xs text-muted-foreground">No marked attempts yet</p>
        )}
      </div>
    </Link>
  );
}
