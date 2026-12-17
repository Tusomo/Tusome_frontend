import type { Metadata } from "next";

import { TutorWhiteboardsView } from "./whiteboards-view";

export const metadata: Metadata = {
  title: "Whiteboards · Smart Revision",
  description: "Draw, annotate and export visual explanations on an infinite canvas.",
};

export default function TutorWhiteboardsPage() {
  return <TutorWhiteboardsView />;
}
