import type { Metadata } from "next";

import { StudentPastPapersView } from "@/components/assessments/student-past-papers-view";

export const metadata: Metadata = {
  title: "Past papers · Smart Revision",
  description: "Read real examination papers on screen, whenever you practise.",
};

export default function StudentPastPapersPage() {
  return <StudentPastPapersView />;
}
