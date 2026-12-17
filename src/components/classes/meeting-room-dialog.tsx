"use client";

import { PenTool, RefreshCw, Video, VideoOff } from "lucide-react";
import * as React from "react";
import { toast } from "sonner";

import { ConfirmDialog } from "@/components/console/confirm-dialog";
import { EmptyBlock, ErrorBlock, LoadingBlock } from "@/components/console/query-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { describeError } from "@/lib/api/client";
import type {
  ClassMeeting,
  ClassSummary,
  MeetingAttendanceRow,
  MeetingAttendanceStatus,
} from "@/lib/api/types";
import { formatClassTime, formatDateTime } from "@/lib/format";
import {
  useAdjustMeetingAttendance,
  useClass,
  useCreateClassMeeting,
  useEndClassMeeting,
  useJoinClass,
  useMeetingAttendance,
  useSyncMeetingAttendance,
} from "@/lib/query/classes";

import { ClassroomCallModal, type ClassroomCallGrant } from "./classroom-call-modal";

const STATUS_OPTIONS: { value: MeetingAttendanceStatus; label: string }[] = [
  { value: "present", label: "Present" },
  { value: "late", label: "Late" },
  { value: "left_early", label: "Left early" },
  { value: "absent", label: "Absent" },
  { value: "excused", label: "Excused" },
];

function formatDuration(seconds: number): string {
  if (!seconds) return "—";
  const total = Math.round(seconds / 60);
  return total < 60 ? `${total} min` : `${Math.floor(total / 60)} h ${total % 60} min`;
}

/** Host controls for the class' live room plus its attendance sync. */
export function MeetingRoomDialog({
  classItem,
}: {
  /** Only the identity and the times are needed; dashboards pass a projection. */
  classItem: Pick<ClassSummary, "id" | "title" | "starts_at" | "ends_at">;
}) {
  const [open, setOpen] = React.useState(false);
  const [live, setLive] = React.useState<ClassMeeting | null>(null);
  const detail = useClass(classItem.id);
  const attendance = useMeetingAttendance(classItem.id, open);
  const createRoom = useCreateClassMeeting();
  const joinClass = useJoinClass();
  const endRoom = useEndClassMeeting();
  const sync = useSyncMeetingAttendance();

  const meeting = detail.data?.meeting;
  // `has_room` is true only once a real Zoom meeting number exists; a legacy
  // Video SDK row carries a session name but nothing joinable.
  const hasRoom = Boolean(meeting?.has_room);

  // The browser credential for the Zoom meeting the class uses in-page.
  const liveGrant: ClassroomCallGrant | null =
    live && live.signature && live.meeting_number
      ? {
          provider: "zoom",
          meetingNumber: live.meeting_number,
          sdkKey: live.sdk_key,
          password: live.meeting_passcode,
          zak: live.zak,
          signature: live.signature,
          userName: live.user_name,
          isOwner: live.is_owner,
        }
      : null;

  function provision() {
    createRoom.mutate(classItem.id, {
      onSuccess: () => toast.success("Meeting room created."),
      onError: (error) =>
        toast.error(describeError(error, "The room could not be created right now.")),
    });
  }

  /** Hosts exchange their own join request for a short-lived Zoom signature. */
  function enterRoom() {
    joinClass.mutate(
      { id: classItem.id },
      {
        onSuccess: (grant) => {
          if (!grant.signature || !grant.meeting_number) {
            toast.error("Zoom did not return a joinable room. Try again in a moment.");
            return;
          }
          setLive(grant);
          setOpen(false);
        },
        onError: (error) => toast.error(describeError(error, "The room could not be opened.")),
      },
    );
  }

  function exitCall() {
    setLive(null);
    setOpen(true);
  }

  function closeRoom() {
    endRoom.mutate(classItem.id, {
      onSuccess: () => toast.success("Meeting ended and join invitations revoked."),
      onError: (error) => toast.error(describeError(error, "The meeting could not be ended.")),
    });
  }

  function pullAttendance() {
    sync.mutate(classItem.id, {
      onSuccess: (data) => {
        if (data.skipped) {
          toast.info(
            data.reason === "zoom_no_presence"
              ? "Zoom has not reported any participants yet. Sync again once students join."
              : "There is no platform room to sync for this class.",
          );
          return;
        }
        const total = Object.values(data.counts).reduce((sum, value) => sum + (value ?? 0), 0);
        toast.success(`Attendance synced for ${total} student(s).`);
      },
      onError: (error) =>
        toast.error(describeError(error, "Attendance could not be synced from the room.")),
    });
  }


  return (
    <>
      <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          <Video className="size-4" aria-hidden />
          Meeting room
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{classItem.title}</DialogTitle>
          <DialogDescription>
            {formatClassTime(classItem.starts_at, classItem.ends_at)} · the classroom opens
            in-page; students join with a single-use, short-lived invitation.
          </DialogDescription>
        </DialogHeader>

        {detail.isPending ? <LoadingBlock rows={2} label="Loading the room" /> : null}
        {detail.isError ? (
          <ErrorBlock
            message="We could not load the meeting state."
            onRetry={() => void detail.refetch()}
          />
        ) : null}

        {meeting && !live ? (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant={hasRoom ? "secondary" : "outline"}>Zoom</Badge>
              <Badge variant={hasRoom ? "secondary" : "outline"}>
                {hasRoom ? meeting.status || "ready" : "no room yet"}
              </Badge>
              {meeting.last_synced_at ? (
                <span className="text-xs text-muted-foreground">
                  Synced {formatDateTime(meeting.last_synced_at)}
                </span>
              ) : null}
            </div>

            {hasRoom ? (
              <p className="text-xs text-muted-foreground">
                Students join with a short-lived Zoom signature issued by this platform, so the
                session cannot be entered without a fresh join request.
              </p>
            ) : null}

            {meeting.last_error ? (
              <p className="rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
                {meeting.last_error}
              </p>
            ) : null}

            <div className="flex flex-wrap items-center gap-2">
              {hasRoom ? (
                <Button size="sm" onClick={enterRoom} disabled={joinClass.isPending}>
                  <Video className="size-4" aria-hidden />
                  {joinClass.isPending ? "Opening room…" : "Join room"}
                </Button>
              ) : (
                <Button size="sm" onClick={provision} disabled={createRoom.isPending}>
                  <Video className="size-4" aria-hidden />
                  {createRoom.isPending ? "Creating room…" : "Create room"}
                </Button>
              )}

              {hasRoom && meeting.status !== "ended" ? (
                <ConfirmDialog
                  trigger={
                    <Button size="sm" variant="outline" disabled={endRoom.isPending}>
                      <VideoOff className="size-4" aria-hidden />
                      End meeting
                    </Button>
                  }
                  title="End the meeting?"
                  description="The live room closes and every outstanding join invitation is revoked. Students need a fresh join request to re-enter."
                  confirmLabel="End meeting"
                  destructive
                  pending={endRoom.isPending}
                  onConfirm={closeRoom}
                />
              ) : null}

              <Button
                size="sm"
                variant="outline"
                onClick={pullAttendance}
                disabled={sync.isPending || !hasRoom}
              >
                <RefreshCw
                  className={`size-4 ${sync.isPending ? "animate-spin" : ""}`}
                  aria-hidden
                />
                {sync.isPending ? "Syncing…" : "Sync attendance"}
              </Button>
            </div>

            <AttendanceList
              rows={attendance.data?.results ?? []}
              isPending={attendance.isPending}
              isError={attendance.isError}
              onRetry={() => void attendance.refetch()}
              classId={classItem.id}
            />
          </div>
        ) : null}
      </DialogContent>
    </Dialog>

      {liveGrant ? (
        <ClassroomCallModal
          title={classItem.title}
          grant={liveGrant}
          actions={
            <Button asChild size="sm" variant="outline">
              <a href="/tutor/whiteboards" target="_blank" rel="noopener noreferrer">
                <PenTool className="size-4" aria-hidden />
                Open whiteboard
              </a>
            </Button>
          }
          onClose={exitCall}
          onLeave={exitCall}
        />
      ) : null}
    </>
  );
}

type AttendanceListProps = {
  classId: string;
  rows: MeetingAttendanceRow[];
  isPending: boolean;
  isError: boolean;
  onRetry: () => void;
};

/** Synced rows with a manual override per student; a manual row is never re-synced. */
function AttendanceList({ classId, rows, isPending, isError, onRetry }: AttendanceListProps) {
  const adjust = useAdjustMeetingAttendance();

  function override(studentId: string, status: string) {
    adjust.mutate(
      { id: classId, studentId, status: status as MeetingAttendanceStatus },
      {
        onSuccess: () => toast.success("Attendance updated."),
        onError: (error) => toast.error(describeError(error, "That change was not saved.")),
      },
    );
  }

  if (isPending) return <LoadingBlock rows={3} label="Loading meeting attendance" />;
  if (isError) {
    return <ErrorBlock message="We could not load the meeting attendance." onRetry={onRetry} />;
  }
  if (rows.length === 0) {
    return (
      <EmptyBlock
        title="No meeting data yet"
        description="Once students have joined, press Sync attendance to grade everyone from the room's participant records."
      />
    );
  }

  return (
    <ul className="divide-y divide-border rounded-lg border border-border">
      {rows.map((row) => (
        <li
          key={row.id}
          className="flex flex-col gap-2 p-3 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="min-w-0">
            <p className="truncate text-sm font-medium">
              {row.student.full_name || row.student.email}
            </p>
            <p className="truncate text-xs text-muted-foreground">
              {formatDuration(row.duration_seconds)} · {row.source_label}
              {row.adjusted_by ? ` · ${row.adjusted_by}` : ""}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant="outline">{row.status_label}</Badge>
            <Select
              value={row.status}
              onValueChange={(value) => override(row.student.id, value)}
              disabled={adjust.isPending}
            >
              <SelectTrigger
                className="w-36"
                aria-label={`Attendance for ${row.student.full_name || row.student.email}`}
              >
                <SelectValue placeholder="Set status" />
              </SelectTrigger>
              <SelectContent>
                {STATUS_OPTIONS.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </li>
      ))}
    </ul>
  );
}

