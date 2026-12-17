import type { Metadata } from "next";

import { TutorTopicsView } from "@/components/academics/tutor-topics-view";

export const metadata: Metadata = {
  title: "Topics · Smart Revision",
  description: "Keep the topic list of the subjects you teach current.",
};

export default function TutorTopicsPage() {
  return <TutorTopicsView />;
}
