"use client";

import { Radio, Users } from "lucide-react";

import { MeetingRoomDialog } from "@/components/classes/meeting-room-dialog";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { DashboardClassRow } from "@/lib/api/types";
import { formatClassTime } from "@/lib/format";

/**
 * "You are teaching now" banner for the tutor dashboard.
 *
 * The row stays for as long as the classroom is open, so a tutor who opens the
 * dashboard mid-lesson lands on the room controls instead of the next lesson.
 * It renders nothing when no room is open — an empty banner would be noise.
 */
export function LiveClassStrip({ classes }: { classes: DashboardClassRow[] }) {
  if (classes.length === 0) return null;

  return (
    <Card className="rounded-xl border border-destructive/30 bg-destructive/5 shadow-none ring-0">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 font-display text-2xl font-normal tracking-tight text-foreground">
          <Radio className="size-5 text-destructive" strokeWidth={1.75} aria-hidden />
          Happening now
        </CardTitle>
        <CardDescription>
          These rooms are open. Students can walk in until the join window closes.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        {classes.map((item) => (
          <div
            key={item.id}
            className="flex flex-col gap-3 rounded-lg border border-border bg-card p-3 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-sm font-medium break-words sm:truncate">{item.title}</p>
                <Badge variant="destructive">Live</Badge>
                {item.level ? <Badge variant="outline">{item.level}</Badge> : null}
              </div>
              <p className="text-xs text-muted-foreground">
                {formatClassTime(item.starts_at, item.ends_at)}
                {item.topic ? ` · ${item.topic}` : ""}
              </p>
              <p className="flex items-center gap-1 text-xs text-muted-foreground">
                <Users className="size-3" aria-hidden />
                {item.enrolled_count} of {item.capacity} seats taken
                {item.meeting_status ? ` · room ${item.meeting_status}` : " · no room yet"}
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <MeetingRoomDialog classItem={item} />
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
