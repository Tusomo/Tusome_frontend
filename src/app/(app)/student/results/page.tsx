import type { Metadata } from "next";

import { StudentResultsView } from "@/components/assessments/student-results-view";

export const metadata: Metadata = {
  title: "Results · Tusome",
  description: "Marks and feedback for every released assessment.",
};

export default function StudentResultsPage() {
  return <StudentResultsView />;
}
