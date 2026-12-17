import type { LucideIcon } from "lucide-react";
import { Zap } from "lucide-react";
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
  /** Column count for the tile grid; defaults to the historical two columns. */
  columns?: 2 | 3;
};

const GRID_COLUMNS = {
  2: "grid-cols-2",
  3: "grid-cols-2 sm:grid-cols-3",
} as const;

/** Shortcuts to the destinations this role uses every day. */
export function QuickAccess({
  items,
  description = "The pages you use most.",
  columns = 2,
}: QuickAccessProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Zap className="size-4 text-brand-gold" aria-hidden />
          Quick access
        </CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent>
        <ul className={cn("grid gap-2", GRID_COLUMNS[columns])}>
          {items.map(({ href, label, description: itemDescription, icon: Icon }) => (
            <li key={href}>
              <Link
                href={href}
                className="flex h-full flex-col gap-1.5 rounded-xl p-3 ring-1 ring-foreground/10 transition-colors hover:bg-accent/40 hover:ring-primary/30 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
              >
                <span className="flex size-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <Icon className="size-4" aria-hidden />
                </span>
                <span className="font-heading text-sm leading-tight font-semibold">{label}</span>
                <span className="line-clamp-2 text-xs text-muted-foreground">
                  {itemDescription}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}