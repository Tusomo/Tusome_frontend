"use client";

import { ArrowLeft, ShieldCheck, TriangleAlert } from "lucide-react";
import * as React from "react";
import { toast } from "sonner";

import { ClassroomCallModal, type ClassroomCallGrant } from "@/components/classes/classroom-call-modal";
import { PageHeader } from "@/components/console/page-header";
import { LoadingBlock } from "@/components/console/query-state";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { describeError } from "@/lib/api/client";
import type { JoinSessionGrant } from "@/lib/api/types";
import { useAuthorizeJoinSession } from "@/lib/query/classes";

/**
 * Exchanges the single-use join session for the Zoom credential.
 *
 * The credential lives only in this component's state: it is never written to the
 * URL, to storage or to a TanStack cache, so a shared screen or a back button
 * cannot leak it and the token cannot be replayed from history. The call renders
 * in-page through the Meeting SDK; no meeting link, number or passcode is shown.
 */
export function JoinSessionView({ sessionId, token }: { sessionId: string; token: string }) {
  const authorize = useAuthorizeJoinSession();
  const [grant, setGrant] = React.useState<JoinSessionGrant | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const started = React.useRef(false);
  // A missing token is a render-time fact, not an effect side effect.
  const message = token
    ? error
    : "This invitation is incomplete. Go back to your classes and press Join again.";
  const embedded = Boolean(grant?.signature && grant?.meeting_number);
  // The provider credential handed to the shared classroom shell.
  const callGrant: ClassroomCallGrant | null =
    grant && grant.signature && grant.meeting_number
      ? {
          provider: "zoom",
          meetingNumber: grant.meeting_number,
          sdkKey: grant.sdk_key,
          password: grant.meeting_passcode,
          zak: grant.zak,
          signature: grant.signature,
          userName: grant.user_name,
          isOwner: grant.is_owner,
        }
      : null;

  React.useEffect(() => {
    if (started.current || !token) return;
    started.current = true;

    authorize.mutate(
      { sessionId, token },
      {
        onSuccess: (data) => setGrant(data),
        onError: (failure) =>
          setError(describeError(failure, "This invitation is no longer valid. Press Join again.")),
      },
    );
  }, [authorize, sessionId, token]);

  function leaveCall() {
    toast.info("You left the classroom.");
    setGrant(null);
    setError("You left the classroom. Return to your classes and press Join to re-enter.");
  }

  return (
    <div className="mx-auto max-w-xl space-y-6">
      <PageHeader
        eyebrow="Classroom"
        title={grant?.title ?? "Joining your class"}
        description="Your invitation is single use and expires in a few minutes. Keep this page open; re-join from your classes if you close it."
        actions={
          <Button asChild variant="outline">
            <a href="/student/classes">
              <ArrowLeft className="size-4" aria-hidden />
              Back to classes
            </a>
          </Button>
        }
      />

      {!grant && !message ? <LoadingBlock rows={2} label="Preparing the meeting" /> : null}

      {message && !grant ? (
        <Card className="border-destructive/40 bg-destructive/5">
          <CardHeader className="gap-1">
            <CardTitle className="flex items-center gap-2 text-base text-destructive">
              <TriangleAlert className="size-4" aria-hidden />
              We could not open this class
            </CardTitle>
            <CardDescription>{message}</CardDescription>
          </CardHeader>
          <CardContent>
            <Button asChild>
              <a href="/student/classes">Back to my classes</a>
            </Button>
          </CardContent>
        </Card>
      ) : null}

      {grant ? (
        <Card>
          <CardHeader className="gap-1">
            <CardTitle className="flex items-center gap-2 text-base">
              <ShieldCheck className="size-4 text-primary" aria-hidden />
              You are cleared to join
            </CardTitle>
            <CardDescription>
              {embedded
                ? "Your place is confirmed and the room opened for you. The credential is short-lived, so re-join from your classes if you close the tab."
                : "Your place is confirmed. The room is not answering yet, so try Join again from your classes in a moment."}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {embedded ? (
              <p className="text-xs text-muted-foreground">
                The live room is open in full screen. Closing the tab also leaves the room; press
                Join again from your classes to re-enter.
              </p>
            ) : (
              <p className="text-xs text-muted-foreground">
                If the room does not open, return to your classes and press Join again — that issues
                a fresh single-use invitation, or ask your tutor to open the room.
              </p>
            )}
          </CardContent>
        </Card>
      ) : null}

      {embedded && callGrant && grant ? (
        <ClassroomCallModal
          title={grant.title}
          grant={callGrant}
          onClose={leaveCall}
          onLeave={leaveCall}
        />
      ) : null}
    </div>
  );
}
