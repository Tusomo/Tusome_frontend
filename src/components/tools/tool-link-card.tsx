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

/** Dashboard card that opens a tool's full page in its own console. */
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
        "group flex h-full w-full items-start gap-4 rounded-2xl bg-card p-4 text-left ring-1 ring-foreground/10 transition-all duration-200 hover:-translate-y-0.5 hover:ring-primary/30 hover:shadow-sm focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none motion-reduce:hover:translate-y-0",
        className,
      )}
    >
      <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
        <Icon className="size-5" aria-hidden />
      </span>
      <span className="min-w-0 flex-1 space-y-1">
        <span className="block font-heading text-sm font-semibold">{label}</span>
        <span className="block text-xs text-muted-foreground">{description}</span>
      </span>
      <span className="inline-flex shrink-0 items-center gap-1 self-center text-xs font-medium text-primary">
        Open
        <ArrowRight className="size-3.5" aria-hidden />
      </span>
    </Link>
  );
}
