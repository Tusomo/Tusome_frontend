"use client";

import { Search, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";

export type FilterOption = { value: string; label: string };

/* ------------------------------------------------------------------- search */

type FilterSearchProps = {
  id: string;
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  /** Accessible name; the field has no visible label to save vertical space. */
  label?: string;
  className?: string;
};

export function FilterSearch({
  id,
  value,
  onChange,
  placeholder,
  label = "Search",
  className,
}: FilterSearchProps) {
  return (
    <div className={cn("relative col-span-2 min-w-0 sm:col-auto sm:w-64", className)}>
      <Search
        className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
        aria-hidden
      />
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <Input
        id={id}
        type="search"
        placeholder={placeholder}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="pl-8"
      />
    </div>
  );
}

/* ------------------------------------------------------------------- select */

type FilterSelectProps = {
  id: string;
  label: string;
  value: string;
  options: readonly FilterOption[];
  onValueChange: (value: string) => void;
  disabled?: boolean;
  className?: string;
};

/** Compact dropdown whose name is exposed to assistive tech only. */
export function FilterSelect({
  id,
  label,
  value,
  options,
  onValueChange,
  disabled = false,
  className,
}: FilterSelectProps) {
  return (
    <div className={cn("col-span-1 min-w-0 sm:w-44", className)}>
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <Select value={value} onValueChange={onValueChange} disabled={disabled}>
        <SelectTrigger id={id} aria-label={label} className="w-full">
          <SelectValue placeholder={label} />
        </SelectTrigger>
        <SelectContent>
          {options.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

/* -------------------------------------------------------------------- chips */

type FilterChipsProps = {
  label: string;
  value: string;
  options: readonly FilterOption[];
  onChange: (value: string) => void;
  className?: string;
};

/** Single-choice chip row for short enumerations such as statuses. */
export function FilterChips({ label, value, options, onChange, className }: FilterChipsProps) {
  return (
    <div
      role="group"
      aria-label={label}
      className={cn("col-span-2 flex flex-wrap items-center gap-1.5 sm:col-auto", className)}
    >
      {options.map((option) => {
        const active = option.value === value;

        return (
          <Button
            key={option.value}
            type="button"
            size="sm"
            variant={active ? "default" : "ghost"}
            aria-pressed={active}
            onClick={() => onChange(option.value)}
            className={cn(
              "h-8 rounded-full px-3 font-medium",
              active ? "shadow-sm" : "text-muted-foreground",
            )}
          >
            {option.label}
          </Button>
        );
      })}
    </div>
  );
}

/* -------------------------------------------------------------------- reset */

type ClearFiltersProps = {
  onClear: () => void;
  label?: string;
  className?: string;
};

export function ClearFilters({ onClear, label = "Reset", className }: ClearFiltersProps) {
  return (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      onClick={onClear}
      className={cn("col-span-2 h-8 justify-self-start text-muted-foreground sm:col-auto", className)}
    >
      <X className="size-3.5" aria-hidden />
      {label}
    </Button>
  );
}
