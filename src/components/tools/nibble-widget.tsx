"use client";

import * as React from "react";

import { ErrorBlock, LoadingBlock } from "@/components/console/query-state";
import { describeError } from "@/lib/api/client";
import {
  NIBBLE_WIDGET_ORIGIN,
  WIDGET_READY_MESSAGE,
  WIDGET_SESSION_MESSAGE,
  WIDGET_SESSION_REFRESH_MESSAGE,
  widgetEmbedUrl,
  type NibbleWidget,
} from "@/lib/integrations/nibble";
import { useWidgetLaunch } from "@/lib/query/integrations";

type WidgetMessage = {
  type?: unknown;
  widgetId?: unknown;
};

/**
 * Full-page embed for one Nibble Learn widget.
 *
 * The widget cannot authenticate itself. Mounting the page asks Django to mint
 * a short-lived session token; when the iframe announces it is ready, the token
 * is posted back to the widget's exact origin. When the widget asks for a fresh
 * session (expiring TTL, execution limit or auth failure), the host mints a
 * replacement and pushes it over the same validated bridge without reloading
 * the iframe or losing the conversation.
 */
export function NibbleWidgetEmbed({ widget }: { widget: NibbleWidget }) {
  const [sessionToken, setSessionToken] = React.useState<string | null>(null);
  const iframeRef = React.useRef<HTMLIFrameElement>(null);
  const sessionTokenRef = React.useRef<string | null>(null);
  const startedRef = React.useRef(false);
  const mintingRef = React.useRef(false);
  const launch = useWidgetLaunch(widget.id);
  const { mutate } = launch;

  const postTokenToFrame = React.useCallback(
    (token: string) => {
      iframeRef.current?.contentWindow?.postMessage(
        { type: WIDGET_SESSION_MESSAGE, sessionToken: token, widgetId: widget.id },
        NIBBLE_WIDGET_ORIGIN,
      );
    },
    [widget.id],
  );

  const mintSession = React.useCallback(() => {
    if (mintingRef.current) return;
    mintingRef.current = true;
    mutate(undefined, {
      onSuccess: (data) => {
        sessionTokenRef.current = data.session_token;
        setSessionToken(data.session_token);
        postTokenToFrame(data.session_token);
      },
      onSettled: () => {
        mintingRef.current = false;
      },
    });
  }, [mutate, postTokenToFrame]);

  React.useEffect(() => {
    // Strict Mode re-runs mount effects in development; mint only once so one
    // page open spends a single Nibble Learn launch.
    if (startedRef.current) return;
    startedRef.current = true;
    mintSession();
  }, [mintSession]);

  React.useEffect(() => {
    function handleMessage(event: MessageEvent) {
      // Only the widget's own origin, sent from our iframe, may request a token.
      if (event.origin !== NIBBLE_WIDGET_ORIGIN) return;
      const frame = iframeRef.current;
      if (!frame || event.source !== frame.contentWindow) return;

      const data = event.data as WidgetMessage | null;
      if (!data) return;
      if (String(data.widgetId) !== widget.id) return;

      if (data.type === WIDGET_READY_MESSAGE) {
        const token = sessionTokenRef.current;
        if (token) postTokenToFrame(token);
        return;
      }

      if (data.type === WIDGET_SESSION_REFRESH_MESSAGE) {
        // Re-launch server-side, then push the fresh token when it arrives.
        mintSession();
      }
    }

    window.addEventListener("message", handleMessage);
    return () => window.removeEventListener("message", handleMessage);
  }, [mintSession, postTokenToFrame, widget.id]);

  const showLoading = !sessionToken && (launch.isPending || !launch.isError);

  return (
    <section
      aria-label={widget.label}
      className="overflow-hidden rounded-2xl bg-card ring-1 ring-foreground/10"
    >
      {launch.isError ? (
        <div className="p-4">
          <ErrorBlock
            message={describeError(
              launch.error,
              `${widget.label} could not be opened. Please try again.`,
            )}
            onRetry={mintSession}
          />
        </div>
      ) : null}

      {showLoading ? (
        <div className="p-4">
          <LoadingBlock rows={4} label={`Preparing ${widget.label}`} />
        </div>
      ) : null}

      {sessionToken ? (
        <iframe
          ref={iframeRef}
          src={widgetEmbedUrl(widget)}
          title={widget.label}
          allow="clipboard-write"
          className="min-h-[40rem] w-full rounded-2xl border-0 bg-background"
        />
      ) : null}
    </section>
  );
}
