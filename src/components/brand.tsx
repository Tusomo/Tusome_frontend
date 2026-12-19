import Link from "next/link";

import { cn } from "@/lib/utils";

type BrandProps = {
  className?: string;
  href?: string;
  /** Render the light/white mark for dark forest-green or terracotta surfaces. */
  inverted?: boolean;
};

export function GraduationCapMark({
  className,
  inverted = false,
}: {
  className?: string;
  inverted?: boolean;
}) {
  return (
    <svg
      viewBox="0 0 32 24"
      fill="none"
      aria-hidden="true"
      className={cn("h-6 w-7 shrink-0", className)}
    >
      <path
        d="M16 2L2 8.5L16 15L30 8.5L16 2Z"
        className={inverted ? "fill-white" : "fill-[#13502D] dark:fill-[#22C55E]"}
      />
      <path
        d="M7 11.8V18.5C10 17.2 13 16.5 16 16.5C19 16.5 22 17.2 25 18.5V11.8L16 16L7 11.8Z"
        className={inverted ? "fill-[#DDF2E3]" : "fill-[#15B54D] dark:fill-[#86EFAC]"}
      />
      <path
        d="M5 10V15"
        className={inverted ? "stroke-white" : "stroke-[#13502D] dark:stroke-[#22C55E]"}
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <circle cx="5" cy="15.5" r="1.6" fill="#FFD926" />
      <path d="M5 16.5L3.6 21.5H6.4L5 16.5Z" fill="#FFD926" />
    </svg>
  );
}

export function Brand({ className, href = "/", inverted = false }: BrandProps) {
  return (
    <Link
      href={href}
      className={cn(
        "inline-flex items-center gap-2 rounded-md font-display text-[1.4rem] leading-none tracking-tight transition-opacity hover:opacity-85 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none",
        inverted ? "text-white" : "text-[#13502D]",
        className,
      )}
    >
      <GraduationCapMark inverted={inverted} />
      <span>Tusome</span>
    </Link>
  );
}
