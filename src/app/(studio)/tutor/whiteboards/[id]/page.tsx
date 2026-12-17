import type { Metadata } from "next";
import { Suspense } from "react";

import { LoadingBlock } from "@/components/console/query-state";

import { WhiteboardDetailView } from "./whiteboard-view";

export const metadata: Metadata = {
  title: "Whiteboard studio · Smart Revision",
  description: "Draw, save and export a whiteboard.",
};

/**
 * The route param is URL data, so it is read inside a Suspense boundary, the
 * same pattern as the resource detail page.
 */
async function WhiteboardDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <WhiteboardDetailView whiteboardId={id} />;
}

export default function TutorWhiteboardPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense
      fallback={
        <div className="flex h-full items-center justify-center p-6">
          <div className="w-full max-w-xl">
            <LoadingBlock rows={5} label="Opening the studio" />
          </div>
        </div>
      }
    >
      <WhiteboardDetail params={params} />
    </Suspense>
  );
}
