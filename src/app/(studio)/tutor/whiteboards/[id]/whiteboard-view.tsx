"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import type { ReactNode } from "react";

import { ErrorBlock, LoadingBlock } from "@/components/console/query-state";
import { Button } from "@/components/ui/button";
import { useWhiteboard } from "@/lib/query/whiteboards";

/**
 * Full-viewport state panel for the chrome-less studio shell. The studio owns
 * the whole screen, so its loading and error states fill it instead of sitting
 * inside a console page with a header.
 */
function StudioState({ children }: { children: ReactNode }) {
  return (
    <main className="flex h-full items-center justify-center p-6">
      <div className="w-full max-w-xl space-y-4">{children}</div>
    </main>
  );
}

/**
 * Excalidraw draws to a real canvas and reads `window` on import, so the studio
 * is only ever loaded in the browser. `ssr: false` keeps it out of the server
 * render and the route's prefetched payload.
 */
const WhiteboardStudio = dynamic(
  () => import("./whiteboard-studio").then((module) => module.WhiteboardStudio),
  {
    ssr: false,
    loading: () => (
      <StudioState>
        <LoadingBlock rows={5} label="Loading the canvas" />
      </StudioState>
    ),
  },
);

export function WhiteboardDetailView({ whiteboardId }: { whiteboardId: string }) {
  const whiteboard = useWhiteboard(whiteboardId);

  if (whiteboard.isPending) {
    return (
      <StudioState>
        <LoadingBlock rows={5} label="Loading the whiteboard" />
      </StudioState>
    );
  }

  if (whiteboard.isError || !whiteboard.data) {
    return (
      <StudioState>
        <ErrorBlock
          message="This whiteboard could not be opened. It may have been deleted, or it belongs to another tutor."
          onRetry={() => whiteboard.refetch()}
        />
        <Button asChild variant="outline">
          <Link href="/tutor/whiteboards">Exit to whiteboards</Link>
        </Button>
      </StudioState>
    );
  }

  return <WhiteboardStudio key={whiteboard.data.id} whiteboard={whiteboard.data} />;
}
