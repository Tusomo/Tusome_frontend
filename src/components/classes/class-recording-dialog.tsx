"use client";

import { Clapperboard, Copy, RefreshCw } from "lucide-react";
import * as React from "react";
import { toast } from "sonner";

import { ErrorBlock, LoadingBlock } from "@/components/console/query-state";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { describeError } from "@/lib/api/client";
import type { ClassRecordingReason, ClassSummary } from "@/lib/api/types";
import { formatDateTime } from "@/lib/format";
import { useClassRecording, useSyncClassRecording } from "@/lib/query/classes";

/** Plain-language explanation for every "nothing to watch" state. */
const REASONS: Record<Exclude<ClassRecordingReason, "">, string> = {
  class_not_finished:
    "The lesson is not over yet. The recording appears here once the class ends.",
  recording_disabled:
    "This lesson was not recorded. Recording has to be switched on for the server and on the class itself.",
  pending:
    "Zoom has not delivered the recording yet. It can take a few minutes after the lesson, or the recording may have failed.",
  not_recorded: "This class never had a Zoom room, so there is nothing to record.",
};

/**
 * The lesson recording for a finished class.
 *
 * Deliberately honest: when there is nothing to watch the dialog says why instead
 * of showing an empty player. The passcode is only shown because Zoom needs it to
 * open the share link.
 */
export function ClassRecordingDialog({
  classItem,
  isHost = false,
}: {
  classItem: Pick<ClassSummary, "id" | "title">;
  /** Hosts get the "fetch from Zoom" fallback when the webhook missed. */
  isHost?: boolean;
}) {
  const [open, setOpen] = React.useState(false);
  const recording = useClassRecording(classItem.id, open);
  const sync = useSyncClassRecording();

  function pullFromZoom() {
    sync.mutate(classItem.id, {
      onSuccess: (data) =>
        data.available
          ? toast.success("Recording fetched from Zoom.")
          : toast.info("Zoom still has no recording for this class."),
      onError: (error) =>
        toast.error(describeError(error, "The recording could not be fetched.")),
    });
  }

  function copyPasscode(passcode: string) {
    void navigator.clipboard?.writeText(passcode).then(
      () => toast.success("Passcode copied."),
      () => toast.error("Copy the passcode manually."),
    );
  }

  const data = recording.data;

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          <Clapperboard className="size-4" aria-hidden />
          Recording
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{classItem.title}</DialogTitle>
          <DialogDescription>
            The lesson video is hosted by Zoom. Open it here; the passcode is shown only to
            people allowed to watch this class.
          </DialogDescription>
        </DialogHeader>

        {recording.isPending ? <LoadingBlock rows={2} label="Checking the recording" /> : null}
        {recording.isError ? (
          <ErrorBlock
            message="We could not check this class' recording."
            onRetry={() => void recording.refetch()}
          />
        ) : null}

        {data?.available ? (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <Button asChild>
                <a href={data.watch_url} target="_blank" rel="noopener noreferrer">
                  <Clapperboard className="size-4" aria-hidden />
                  Watch recording
                </a>
              </Button>
              {data.passcode ? (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => copyPasscode(data.passcode)}
                >
                  <Copy className="size-4" aria-hidden />
                  Copy passcode
                </Button>
              ) : null}
            </div>
            {data.passcode ? (
              <p className="text-sm text-muted-foreground">
                Passcode <span className="font-mono text-foreground">{data.passcode}</span>
              </p>
            ) : null}
            <p className="text-xs text-muted-foreground">
              {data.recorded_at ? `Recorded ${formatDateTime(data.recorded_at)}` : "Recorded"}
              {data.size_bytes > 0
                ? ` · ${Math.max(1, Math.round(data.size_bytes / (1024 * 1024)))} MB`
                : ""}
            </p>
          </div>
        ) : null}

        {data && !data.available ? (
          <div className="space-y-3">
            <p className="rounded-lg border border-border bg-muted/40 p-3 text-sm text-muted-foreground">
              {REASONS[data.reason === "" ? "not_recorded" : data.reason]}
            </p>
            {isHost && data.reason !== "class_not_finished" ? (
              <Button variant="outline" onClick={pullFromZoom} disabled={sync.isPending}>
                <RefreshCw
                  className={`size-4 ${sync.isPending ? "animate-spin" : ""}`}
                  aria-hidden
                />
                {sync.isPending ? "Checking Zoom…" : "Fetch from Zoom"}
              </Button>
            ) : null}
          </div>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
