import type { Metadata } from "next";

import { TutorPastPapersView } from "@/components/assessments/tutor-past-papers-view";

export const metadata: Metadata = {
  title: "Past papers · Smart Revision",
  description: "Upload examination papers for students to rehearse with.",
};

export default function TutorPastPapersPage() {
  return <TutorPastPapersView />;
}
