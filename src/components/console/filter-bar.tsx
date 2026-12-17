import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

/**
 * Container for the console filter row. Stacks into a two column grid on small
 * screens (one row per pair of controls) and becomes a single line from `sm`.
 */
export function FilterBar({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "grid grid-cols-2 items-center gap-2 rounded-2xl bg-card p-3 ring-1 ring-foreground/10 sm:flex sm:flex-wrap sm:p-3.5",
        className,
      )}
    >
      {children}
    </div>
  );
}

