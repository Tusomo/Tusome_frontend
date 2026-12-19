import type { LucideIcon } from "lucide-react";
import { ArrowRight, Compass } from "lucide-react";
import Link from "next/link";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { cn } from "@/lib/utils";

export type QuickAccessItem = {
  href: string;
  label: string;
  description: string;
  icon: LucideIcon;
};

type QuickAccessProps = {
  items: QuickAccessItem[];
  description?: string;
  columns?: 2 | 3;
};

const GRID_COLUMNS = {
  2: "grid-cols-1 sm:grid-cols-2",
  3: "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3",
} as const;

/** W3Schools-style shortcut rows with crisp standalone dark icons (no icon boxes). */
export function QuickAccess({
  items,
  description = "The pages you use most.",
  columns = 2,
}: QuickAccessProps) {
  return (
    <Card className="rounded-xl border border-border bg-card ring-0 shadow-none">
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-2 font-display text-2xl font-normal tracking-tight text-foreground">
          <Compass className="size-5 text-foreground" strokeWidth={1.75} aria-hidden />
          Quick access
        </CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent>
        <ul className={cn("grid gap-2.5", GRID_COLUMNS[columns])}>
          {items.map(({ href, label, description: itemDescription, icon: Icon }) => (
            <li key={href}>
              <Link
                href={href}
                className="group flex h-full items-center gap-3 rounded-xl border border-border bg-background p-3.5 transition-all hover:border-[#15B54D]/60 hover:bg-muted/40 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
              >
                <Icon
                  className="size-5 shrink-0 text-foreground transition-colors group-hover:text-[#15B54D]"
                  strokeWidth={1.75}
                  aria-hidden
                />
                <div className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold text-foreground">{label}</span>
                  <span className="line-clamp-1 text-xs text-muted-foreground">
                    {itemDescription}
                  </span>
                </div>
                <ArrowRight
                  className="size-4 shrink-0 text-muted-foreground/50 transition-transform group-hover:translate-x-0.5 group-hover:text-[#15B54D]"
                  strokeWidth={1.75}
                  aria-hidden
                />
              </Link>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}
