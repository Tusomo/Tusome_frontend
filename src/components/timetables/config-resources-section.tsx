"use client";

import { Building2, Clock } from "lucide-react";

import { EmptyBlock, ErrorBlock, LoadingBlock } from "@/components/console/query-state";
import {
  ClassroomDialog,
  DeleteResourceButton,
  TimeSlotDialog,
} from "@/components/timetables/config-dialogs";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { SlotKind } from "@/lib/api/types";
import {
  useClassrooms,
  useDeleteClassroom,
  useDeleteTimeSlot,
  useTimeSlots,
} from "@/lib/query/timetables";

const KIND_LABEL: Record<SlotKind, string> = {
  lesson: "Lesson",
  break: "Break",
  lunch: "Lunch",
};

/** Daily periods (lesson, break, lunch) and the physical rooms. */
export function ResourcesSection() {
  const slots = useTimeSlots();
  const rooms = useClassrooms({ page_size: 50, ordering: "name" });
  const deleteSlot = useDeleteTimeSlot();
  const deleteRoom = useDeleteClassroom();

  const roomRows = rooms.data?.results ?? [];

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1.5">
              <CardTitle>Periods</CardTitle>
              <CardDescription>
                The daily bell schedule. Breaks and lunch show on every grid so nobody places a
                lesson in them.
              </CardDescription>
            </div>
            <TimeSlotDialog />
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {slots.isPending ? <LoadingBlock rows={3} label="Loading periods" /> : null}
          {slots.isError ? (
            <ErrorBlock message="We could not load the periods." onRetry={() => slots.refetch()} />
          ) : null}
          {slots.data && slots.data.length === 0 ? (
            <EmptyBlock
              icon={Clock}
              title="No periods yet"
              description="Add the teaching periods first; every lesson is placed into one of them."
            />
          ) : null}
          {slots.data && slots.data.length > 0 ? (
            <ul className="divide-y divide-border">
              {slots.data.map((slot) => (
                <li
                  key={slot.id}
                  className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                >
                  <div className="min-w-0 space-y-0.5">
                    <p className="flex flex-wrap items-center gap-2 text-sm font-medium">
                      {slot.label}
                      <Badge variant={slot.kind === "lesson" ? "outline" : "secondary"}>
                        {KIND_LABEL[slot.kind]}
                      </Badge>
                      {slot.is_active ? null : <Badge variant="secondary">Hidden</Badge>}
                    </p>
                    <p className="text-xs text-muted-foreground tabular-nums">
                      {slot.start_time} – {slot.end_time}
                    </p>
                  </div>
                  <div className="flex items-center gap-1">
                    <TimeSlotDialog slot={slot} />
                    <DeleteResourceButton
                      label={`period ${slot.label}`}
                      title={`Delete ${slot.label}?`}
                      description="Periods still used by a live timetable cannot be deleted — deactivate this one instead."
                      pending={deleteSlot.isPending && deleteSlot.variables === slot.id}
                      onConfirm={() => deleteSlot.mutateAsync(slot.id)}
                    />
                  </div>
                </li>
              ))}
            </ul>
          ) : null}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1.5">
              <CardTitle>Classrooms</CardTitle>
              <CardDescription>
                Rooms the grid can allocate; leave blank when none apply.
              </CardDescription>
            </div>
            <ClassroomDialog />
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {rooms.isPending ? <LoadingBlock rows={3} label="Loading classrooms" /> : null}
          {rooms.isError ? (
            <ErrorBlock
              message="We could not load the classrooms."
              onRetry={() => rooms.refetch()}
            />
          ) : null}
          {!rooms.isPending && !rooms.isError && roomRows.length === 0 ? (
            <EmptyBlock
              icon={Building2}
              title="No classrooms yet"
              description="Optional — add rooms once lessons need a specific place."
            />
          ) : null}
          {roomRows.length > 0 ? (
            <ul className="divide-y divide-border">
              {roomRows.map((room) => (
                <li
                  key={room.id}
                  className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                >
                  <div className="min-w-0 space-y-0.5">
                    <p className="flex items-center gap-2 text-sm font-medium">
                      {room.name}
                      {room.is_active ? null : <Badge variant="secondary">Hidden</Badge>}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {room.building || "No building"} ·{" "}
                      {room.capacity === null ? "Capacity not set" : `${room.capacity} seats`}
                    </p>
                  </div>
                  <div className="flex items-center gap-1">
                    <ClassroomDialog classroom={room} />
                    <DeleteResourceButton
                      label={`classroom ${room.name}`}
                      title={`Delete ${room.name}?`}
                      description="Rooms still used by a live timetable cannot be deleted — mark this one hidden instead."
                      pending={deleteRoom.isPending && deleteRoom.variables === room.id}
                      onConfirm={() => deleteRoom.mutateAsync(room.id)}
                    />
                  </div>
                </li>
              ))}
            </ul>
          ) : null}
        </CardContent>
      </Card>
    </div>
  );
}
