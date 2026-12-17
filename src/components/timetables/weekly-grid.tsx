"use client";

import * as React from "react";

import { EmptyBlock } from "@/components/console/query-state";
import type {
  TimetableGridDay,
  TimetableGridEntry,
  TimetableGridSlot,
} from "@/lib/api/types";
import { cn } from "@/lib/utils";

import { EntryCard } from "./entry-card";

const CUSTOM_TIMES = "custom-times";

type WeeklyGridProps = {
  days: TimetableGridDay[];
  slots: TimetableGridSlot[];
  entries: TimetableGridEntry[];
  /** Only used by the admin builder; personal grids stay read-only. */
  onEntryClick?: (entry: TimetableGridEntry) => void;
  emptyMessage?: string;
  className?: string;
};

function lessonsAt(
  entries: TimetableGridEntry[],
  weekday: number,
  slotId: string | null,
): TimetableGridEntry[] {
  return entries.filter(
    (entry) =>
      entry.day_of_week === weekday &&
      (slotId === null ? !entry.time_slot : entry.time_slot?.id === slotId),
  );
}

function Lesson({
  entry,
  onEntryClick,
}: {
  entry: TimetableGridEntry;
  onEntryClick?: (entry: TimetableGridEntry) => void;
}) {
  if (!onEntryClick) return <EntryCard entry={entry} />;

  return (
    <button
      type="button"
      onClick={() => onEntryClick(entry)}
      aria-label={`Edit ${entry.subject.name} for ${entry.level.name}, ${entry.day_label} at ${entry.start_time}`}
      className="w-full rounded-md focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
    >
      <EntryCard entry={entry} interactive />
    </button>
  );
}

export function WeeklyGrid({
  days,
  slots,
  entries,
  onEntryClick,
  emptyMessage = "Nothing has been placed on this timetable yet.",
  className,
}: WeeklyGridProps) {
  const customEntries = entries.filter((entry) => !entry.time_slot);
  const rows = React.useMemo(
    () => [
      ...slots.map((slot) => ({ key: slot.id, slot })),
      ...(customEntries.length > 0 ? [{ key: CUSTOM_TIMES, slot: null }] : []),
    ],
    [slots, customEntries.length],
  );

  if (entries.length === 0) {
    return <EmptyBlock title="No lessons yet" description={emptyMessage} />;
  }

  return (
    <div className={cn("space-y-4", className)}>
      <div className="space-y-4 lg:hidden">
        {days.map((day) => {
          const dayEntries = entries
            .filter((entry) => entry.day_of_week === day.weekday)
            .sort((left, right) => left.start_time.localeCompare(right.start_time));

          return (
            <section key={day.weekday} className="space-y-2" aria-label={`${day.label} lessons`}>
              <h3 className="font-heading text-sm font-semibold">{day.label}</h3>
              {dayEntries.length === 0 ? (
                <p className="text-sm text-muted-foreground">No lessons.</p>
              ) : (
                <ul className="space-y-2">
                  {dayEntries.map((entry) => (
                    <li key={entry.id} className="flex gap-3">
                      <span className="w-24 shrink-0 text-xs text-muted-foreground">
                        {entry.start_time}–{entry.end_time}
                        <span className="block">{entry.time_slot?.label ?? "Custom time"}</span>
                      </span>
                      <div className="min-w-0 flex-1">
                        <Lesson entry={entry} onEntryClick={onEntryClick} />
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          );
        })}
      </div>

      <div className="hidden overflow-x-auto rounded-lg border border-border lg:block">
        <table className="w-full min-w-[880px] border-collapse text-sm">
          <caption className="sr-only">Weekly timetable</caption>
          <thead>
            <tr className="bg-muted/60">
              <th scope="col" className="w-32 border-b border-border p-2 text-left font-medium">
                Period
              </th>
              {days.map((day) => (
                <th
                  key={day.weekday}
                  scope="col"
                  className="min-w-36 border-b border-l border-border p-2 text-left font-medium"
                >
                  {day.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map(({ key, slot }) => {
              const isBreak = slot !== null && slot.kind !== "lesson";
              return (
                <tr key={key} className={cn(isBreak && "bg-muted/40")}>
                  <th
                    scope="row"
                    className="border-b border-border p-2 text-left align-top font-normal"
                  >
                    <span className="block font-medium">{slot?.label ?? "Custom times"}</span>
                    <span className="block text-xs text-muted-foreground">
                      {slot ? `${slot.start_time}–${slot.end_time}` : "Times set per lesson"}
                    </span>
                  </th>
                  {days.map((day) => {
                    const cellEntries = lessonsAt(entries, day.weekday, slot?.id ?? null);
                    return (
                      <td
                        key={day.weekday}
                        className={cn(
                          "border-b border-l border-border p-2 align-top",
                          isBreak && "bg-muted/30",
                        )}
                      >
                        <div className="space-y-1">
                          {cellEntries.length === 0 ? (
                            <span className="block min-h-10 text-xs text-muted-foreground">
                              {isBreak ? "—" : ""}
                            </span>
                          ) : (
                            cellEntries.map((entry) => (
                              <Lesson key={entry.id} entry={entry} onEntryClick={onEntryClick} />
                            ))
                          )}
                        </div>
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

