import type { Metadata } from "next";

import { StudentAssessmentsView } from "@/components/assessments/student-assessments-view";

export const metadata: Metadata = {
  title: "Assessments · Smart Revision",
  description: "Quizzes, assignments and practice papers released to you.",
};

export default function StudentAssessmentsPage() {
  return <StudentAssessmentsView />;
}
