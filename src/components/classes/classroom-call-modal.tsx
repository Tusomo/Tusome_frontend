"use client";

import { X } from "lucide-react";
import * as React from "react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import { ZoomCall } from "./zoom-call";

/** The provider credential the browser needs to render one classroom in-page. */
export type ClassroomCallGrant = {
  provider: "zoom";
  /** Zoom meeting number the signature is scoped to. */
  meetingNumber: string;
  /** Zoom SDK key (Client ID) the signature was minted with. */
  sdkKey: string;
  /** Passcode Zoom assigned to the meeting. */
  password: string;
  /** Host-only Zoom Access Key; empty for a participant. */
  zak?: string;
  signature: string;
  userName: string;
  isOwner: boolean;
};

type ClassroomCallModalProps = {
  /** Class title shown in the header. */
  title: string;
  /** Provider-specific credential for this participant. */
  grant: ClassroomCallGrant;
  /** Extra header actions, e.g. the tutor "Open whiteboard" button. */
  actions?: React.ReactNode;
  /** Called when the user closes the modal via the header button. */
  onClose: () => void;
  /** Called when the user hangs up through the provider UI. */
  onLeave?: () => void;
  className?: string;
};

/**
 * Full-screen shell for the live classroom call, shared by the tutor meeting
 * room and the student join flow. A slim header keeps the title and any
 * actions, and the call fills the rest of the viewport so the provider UI has
 * the room to breathe. The Zoom grant drives the in-page Meeting SDK call.
 */
export function ClassroomCallModal({
  title,
  grant,
  actions,
  onClose,
  onLeave,
  className,
}: ClassroomCallModalProps) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Live classroom: ${title}`}
      className={cn("fixed inset-0 z-50 flex flex-col bg-background", className)}
    >
      <header className="flex items-center gap-2 border-b border-border px-4 py-3">
        <div className="min-w-0 flex-1">
          <h2 className="truncate font-heading text-base font-semibold">{title}</h2>
          <p className="truncate text-xs text-muted-foreground">Live classroom</p>
        </div>
        {actions ? <div className="flex items-center gap-2">{actions}</div> : null}
        <Button variant="ghost" size="icon-sm" onClick={onClose} aria-label="Close the classroom">
          <X className="size-4" aria-hidden />
        </Button>
      </header>
      <div className="min-h-0 flex-1">
        <ZoomCall
          signature={grant.signature}
          meetingNumber={grant.meetingNumber}
          sdkKey={grant.sdkKey}
          password={grant.password}
          zak={grant.zak}
          userName={grant.userName}
          isOwner={grant.isOwner}
          onLeave={onLeave}
          className="h-full min-h-0 rounded-none border-0"
        />
      </div>
    </div>
  );
}
