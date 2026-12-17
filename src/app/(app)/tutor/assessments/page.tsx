import type { Metadata } from "next";

import { AssessmentManagementView } from "@/components/assessments/assessment-management-view";

export const metadata: Metadata = {
  title: "Assessments · Smart Revision",
  description: "Build quizzes and assignments, then mark submissions.",
};

export default function TutorAssessmentsPage() {
  return <AssessmentManagementView scope="tutor" />;
}
