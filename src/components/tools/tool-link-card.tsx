import { ArrowRight, type LucideIcon } from "lucide-react";
import Link from "next/link";

import { cn } from "@/lib/utils";

type ToolLinkCardProps = {
  href: string;
  label: string;
  description: string;
  icon: LucideIcon;
  className?: string;
};

/** Clean W3Schools-style tool card with standalone dark icon (no background tile). */
export function ToolLinkCard({
  href,
  label,
  description,
  icon: Icon,
  className,
}: ToolLinkCardProps) {
  return (
    <Link
      href={href}
      className={cn(
        "group flex h-full w-full items-center gap-4 rounded-xl border border-border bg-card p-4 text-left transition-all duration-200 hover:-translate-y-0.5 hover:border-[#15B54D]/60 hover:shadow-sm focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none motion-reduce:hover:translate-y-0",
        className,
      )}
    >
      <Icon
        className="size-5 shrink-0 text-foreground transition-colors group-hover:text-[#15B54D]"
        strokeWidth={1.75}
        aria-hidden
      />
      <span className="min-w-0 flex-1 space-y-0.5">
        <span className="block text-sm font-semibold text-foreground">{label}</span>
        <span className="block text-xs text-muted-foreground">{description}</span>
      </span>
      <span className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-[#13502D] dark:text-[#1FD15E]">
        Open
        <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden />
      </span>
    </Link>
  );
}
