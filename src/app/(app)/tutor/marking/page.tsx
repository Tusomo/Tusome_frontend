import type { Metadata } from "next";

import { MarkingCentreView } from "@/components/marking/marking-centre-view";

export const metadata: Metadata = {
  title: "Marking centre · Smart Revision",
  description: "Every submission waiting to be marked, filtered by status and method.",
};

export default function TutorMarkingPage() {
  return <MarkingCentreView basePath="/tutor/marking" />;
}
