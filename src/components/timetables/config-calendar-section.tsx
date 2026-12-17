"use client";

import { CalendarRange } from "lucide-react";

import { EmptyBlock, ErrorBlock, LoadingBlock } from "@/components/console/query-state";
import { DeleteResourceButton, TermDialog } from "@/components/timetables/config-dialogs";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { formatDate } from "@/lib/format";
import { useDeleteTerm, useTerms } from "@/lib/query/timetables";

/** The term calendar: one admin-managed list where exactly one term is current. */
export function CalendarSection() {
  const terms = useTerms();
  const deleteTerm = useDeleteTerm();

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1.5">
            <CardTitle>Terms</CardTitle>
            <CardDescription>
              Every timetable belongs to one term. The current term is the grid students and tutors
              see once it is published.
            </CardDescription>
          </div>
          <TermDialog />
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {terms.isPending ? <LoadingBlock rows={3} label="Loading terms" /> : null}
        {terms.isError ? (
          <ErrorBlock message="We could not load the terms." onRetry={() => terms.refetch()} />
        ) : null}
        {terms.data && terms.data.length === 0 ? (
          <EmptyBlock
            icon={CalendarRange}
            title="No terms yet"
            description="A timetable is always built for one term, so add the term you are planning first."
          />
        ) : null}
        {terms.data && terms.data.length > 0 ? (
          <ul className="divide-y divide-border">
            {terms.data.map((term) => (
              <li
                key={term.id}
                className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
              >
                <div className="min-w-0 space-y-0.5">
                  <p className="flex flex-wrap items-center gap-2 text-sm font-medium">
                    {term.name}
                    {term.is_current ? <Badge variant="secondary">Current</Badge> : null}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {formatDate(term.start_date)} – {formatDate(term.end_date)} ·{" "}
                    {term.timetable_count} timetable
                    {term.timetable_count === 1 ? "" : "s"}
                  </p>
                </div>
                <div className="flex items-center gap-1">
                  <TermDialog term={term} />
                  <DeleteResourceButton
                    label={`term ${term.name}`}
                    title={`Delete ${term.name}?`}
                    description={
                      term.timetable_count > 0
                        ? "Timetable versions still use this term, so the server will refuse the delete. Delete those versions first."
                        : "The term is removed from the calendar. Re-creating the same name later restores this row."
                    }
                    pending={deleteTerm.isPending && deleteTerm.variables === term.id}
                    onConfirm={() => deleteTerm.mutateAsync(term.id)}
                  />
                </div>
              </li>
            ))}
          </ul>
        ) : null}
      </CardContent>
    </Card>
  );
}
