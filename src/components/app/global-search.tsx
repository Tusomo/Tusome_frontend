"use client";

import { Search } from "lucide-react";
import { useRouter } from "next/navigation";
import * as React from "react";

import { Input } from "@/components/ui/input";

type GlobalSearchProps = {
  /** Console-specific resources page that understands `?search=`. */
  action: string;
  placeholder?: string;
  label?: string;
};

/**
 * Header search that hands the term to the role's resource catalogue.
 *
 * Keeping the heavy lifting on the existing list endpoint means results stay
 * permission-scoped and paginated; the header only needs to route.
 */
export function GlobalSearch({
  action,
  placeholder = "Search resources…",
  label = "Search resources",
}: GlobalSearchProps) {
  const router = useRouter();
  const [query, setQuery] = React.useState("");

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const term = query.trim();
    if (!term) return;
    router.push(`${action}?search=${encodeURIComponent(term)}`);
  }

  return (
    <form role="search" onSubmit={handleSubmit} className="relative w-full">
      <Search
        className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
        aria-hidden
      />
      <Input
        type="search"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder={placeholder}
        aria-label={label}
        className="h-9 pl-8"
      />
    </form>
  );
}