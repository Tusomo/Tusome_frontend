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
        fill={inverted ? "#FFFFFF" : "#13502D"}
      />
      <path
        d="M7 11.8V18.5C10 17.2 13 16.5 16 16.5C19 16.5 22 17.2 25 18.5V11.8L16 16L7 11.8Z"
        fill={inverted ? "#DDF2E3" : "#15B54D"}
      />
      <path
        d="M5 10V15"
        stroke={inverted ? "#FFFFFF" : "#13502D"}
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
        inverted ? "text-white" : "text-[#13502D] dark:text-[#EAF6ED]",
        className,
      )}
    >
      <GraduationCapMark inverted={inverted} />
      <span>Smart Revision</span>
    </Link>
  );
}
