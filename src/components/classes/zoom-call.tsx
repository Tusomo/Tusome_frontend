"use client";

import { Loader2, RotateCw, TriangleAlert } from "lucide-react";
import * as React from "react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/**
 * In-page Zoom classroom.
 *
 * The Zoom Meeting SDK is built against React 18 internals — it reads
 * `ReactCurrentOwner`, which React 19 no longer exposes — and no React-19
 * compatible release exists (6.10.5 still pins its peers to react@18.3.1). The
 * app runs React 19, so the SDK must never resolve the app's React.
 *
 * The Client View therefore renders inside a same-origin iframe that loads
 * Zoom's official **ES module** (`esm/client-view.es.min.js`) with React 18.3.1
 * pinned by an import map (`public/zoom/meeting.html`). The earlier UMD bundle
 * (`zoom-meeting-6.10.0.min.js`) resolved its lazy chunks against a webpack
 * publicPath of `""` — this app's origin — so it requested `/zoom/557.*.js`,
 * received the 404 page and hung on "Loading chunk 557" forever. The ES module
 * is one self-contained script with no lazy chunks, which removes that failure.
 *
 * This component only brokers the single-use grant and status events over
 * `postMessage`; the signature, ZAK and passcode never touch storage or the URL.
 *
 * The signature pins the media transport to WebRTC (`video_webrtc_mode`, the one
 * media claim Zoom documents in its Meeting SDK auth reference), so the SDK skips
 * the WASM/SFU engine it would otherwise boot — that engine loads
 * `lib/av/wmsc.min.js` and probes `wss://<rwgHost>/wc/media/…` with no timeout,
 * and it refuses gallery view without `SharedArrayBuffer`. When the network
 * blocks Zoom's media gateway outright, no SDK setting recovers. Zoom's own
 * "join in Zoom" link is therefore not offered as an escape hatch: that link is
 * built from the meeting number and the passcode, which is exactly what this
 * component must not hand out. The venue is this frame, or a retry.
 *
 * The same rule drives the rest of the chrome: the footer names the session
 * ("Live classroom") rather than the meeting number, and nothing here renders a
 * passcode or a join URL. Hidden meeting data is only half of the job — Zoom's
 * client view has no supported API to remove its own header, so the app must not
 * add an invitation surface of its own on top of it.
 *
 * Covering the meeting is the last thing this component may do. Zoom's Client
 * View mounts a `<div id="zmmtg-root">` that its stylesheet makes
 * `position: fixed` with *no* z-index, so an opaque overlay here hides a meeting
 * that is already rendering — exactly the "black screen after join" case Zoom's
 * troubleshooting guide documents. The overlay therefore lifts as soon as the
 * frame reports that the SDK owns the viewport, and only a real error covers the
 * meeting again.
 */
const IFRAME_SRC = "/zoom/meeting.html";

const JOIN_MESSAGE_TYPE = "smart-revision:zoom:join";
const EVENT_MESSAGE_TYPE = "smart-revision:zoom:event";

type ZoomCallProps = {
  /** Short-lived Meeting SDK signature minted for this participant. */
  signature: string;
  /** The Zoom meeting number (`mn`) the signature is scoped to. */
  meetingNumber: string;
  /** Zoom SDK key (Client ID) the signature was minted with; required by join. */
  sdkKey: string;
  /** The meeting passcode Zoom created with the meeting. */
  password?: string;
  /** Host-only Zoom Access Key; empty for a participant. */
  zak?: string;
  userName: string;
  /** A host leaves by ending the meeting; participants only leave it. */
  isOwner?: boolean;
  /** Called when the user leaves through Zoom's own controls. */
  onLeave?: () => void;
  className?: string;
};

type CallStatus = "connecting" | "ready" | "joined" | "error";

type ZoomEvent = {
  type?: string;
  status?: "ready" | "joined" | "error" | "leave" | "progress";
  message?: string;
};

export function ZoomCall({
  signature,
  meetingNumber,
  sdkKey,
  password = "",
  zak = "",
  userName,
  isOwner = false,
  onLeave,
  className,
}: ZoomCallProps) {
  const leaveRef = React.useRef(onLeave);
  const frameRef = React.useRef<HTMLIFrameElement | null>(null);

  const [status, setStatus] = React.useState<CallStatus>("connecting");
  const [error, setError] = React.useState("");
  // The iframe's latest human-readable status, so the overlay never looks frozen
  // while Zoom's media engine boots (which can take a while on a cold cache).
  const [hint, setHint] = React.useState("");
  // Bumping this remounts the iframe, which re-runs the SDK bootstrap and lets
  // the parent re-post the grant. A blocked CDN or a device hiccup is therefore
  // recoverable without closing the classroom.
  const [reloadKey, setReloadKey] = React.useState(0);

  const retry = React.useCallback(() => {
    setStatus("connecting");
    setError("");
    setHint("");
    setReloadKey((key) => key + 1);
  }, []);

  React.useEffect(() => {
    leaveRef.current = onLeave;
  }, [onLeave]);

  /**
   * Hand the grant to the iframe once its bundle has loaded. Re-posting on any
   * later load (for example when Zoom redirects to the leave page) is ignored by
   * the page, which only starts a join once.
   */
  const sendGrant = React.useCallback(() => {
    const frame = frameRef.current?.contentWindow;
    if (!frame) return;
    // `?debug=1` on the app URL turns on the SDK's verbose log and the media-CDN
    // probe inside the frame. It travels with the grant so the frame's own URL
    // never has to carry a flag (and the iframe src stays identical server-side).
    const debug = new URLSearchParams(window.location.search).get("debug") === "1";
    frame.postMessage(
      {
        type: JOIN_MESSAGE_TYPE,
        debug,
        grant: { signature, meetingNumber, sdkKey, password, zak, userName },
      },
      window.location.origin,
    );
  }, [signature, meetingNumber, sdkKey, password, zak, userName]);

  React.useEffect(() => {
    function onMessage(event: MessageEvent) {
      if (event.origin !== window.location.origin) return;
      if (event.source !== frameRef.current?.contentWindow) return;
      const data = event.data as ZoomEvent | null;
      if (!data || data.type !== EVENT_MESSAGE_TYPE) return;

      if (data.status === "ready") {
        // The SDK is mounted and rendering its own UI. Nothing of ours may cover
        // it again, so only the initial "connecting" state may advance to here —
        // a stale "ready" can never overwrite an error or an established join.
        setStatus((current) => (current === "connecting" ? "ready" : current));
      } else if (data.status === "joined") {
        setStatus("joined");
      } else if (data.status === "error") {
        setStatus("error");
        setError(data.message || "The classroom could not be opened.");
      } else if (data.status === "leave") {
        leaveRef.current?.();
      } else if (data.status === "progress") {
        setHint(data.message || "");
      }
    }

    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, []);

  return (
    <div
      className={cn(
        "relative flex h-[70vh] min-h-[26rem] flex-col overflow-hidden rounded-xl border bg-background",
        className,
      )}
    >
      <iframe
        key={reloadKey}
        ref={frameRef}
        src={IFRAME_SRC}
        title="Zoom classroom"
        onLoad={sendGrant}
        allow="camera; microphone; display-capture; fullscreen; autoplay; clipboard-write"
        className="min-h-0 w-full flex-1 border-0"
      />

      {status === "connecting" ? (
        <div
          role="status"
          className="absolute inset-0 z-40 flex flex-col items-center justify-center gap-2 bg-background text-sm text-muted-foreground"
        >
          <Loader2 className="size-5 animate-spin" aria-hidden />
          Connecting to the classroom…
          {hint ? (
            <p className="max-w-sm text-center text-xs text-muted-foreground">{hint}</p>
          ) : null}
        </div>
      ) : null}

      {status === "error" ? (
        <div
          role="alert"
          className="absolute inset-0 z-40 flex flex-col items-center justify-center gap-2 bg-background px-6 text-center"
        >
          <TriangleAlert className="size-5 text-destructive" aria-hidden />
          <p className="text-sm font-medium text-destructive">
            We could not open the classroom
          </p>
          <p className="max-w-md text-sm text-muted-foreground">{error}</p>
          <div className="mt-2 flex flex-wrap items-center justify-center gap-2">
            <Button size="sm" variant="outline" onClick={retry}>
              <RotateCw className="size-4" aria-hidden />
              Try again
            </Button>
          </div>
          <p className="max-w-md text-xs text-muted-foreground">
            If this keeps happening, ask your tutor to reopen the room, then press Try again.
          </p>
        </div>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-2 border-t bg-background px-3 py-2">
        <span className="text-xs text-muted-foreground">
          Live classroom
          {isOwner ? " · you are the host" : ""}
          {status === "ready" ? " · connecting…" : ""}
        </span>
        <div className="flex items-center gap-2">
          {status === "ready" ? (
            <Button size="sm" variant="ghost" onClick={retry}>
              <RotateCw className="size-4" aria-hidden />
              Try again
            </Button>
          ) : null}
          <Button size="sm" variant="destructive" onClick={() => leaveRef.current?.()}>
            Leave
          </Button>
        </div>
        {/* Zoom's own explanation of what it is waiting for (from the late
            watchdog notice), shown beside the meeting instead of over it. */}
        {status === "ready" && hint ? (
          <p className="w-full text-xs text-muted-foreground">{hint}</p>
        ) : null}
      </div>
    </div>
  );
}
