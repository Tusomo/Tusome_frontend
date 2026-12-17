import type { Metadata } from "next";

import { AssessmentManagementView } from "@/components/assessments/assessment-management-view";

export const metadata: Metadata = {
  title: "Assessments · Smart Revision",
  description: "Every assessment on the platform, with its audience and results.",
};

export default function AdminAssessmentsPage() {
  return <AssessmentManagementView scope="admin" />;
}
