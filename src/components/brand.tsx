import { GraduationCap } from "lucide-react";
import Link from "next/link";

import { cn } from "@/lib/utils";

type BrandProps = {
  className?: string;
  href?: string;
};

export function Brand({ className, href = "/" }: BrandProps) {
  return (
    <Link
      href={href}
      className={cn(
        "inline-flex items-center gap-2 rounded-md font-heading text-base font-semibold tracking-tight",
        className,
      )}
    >
      <span className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground ring-2 ring-brand-gold/70 ring-offset-2 ring-offset-background">
        <GraduationCap className="size-4 text-brand-gold" aria-hidden />
      </span>
      <span>Smart Revision</span>
    </Link>
  );
}
