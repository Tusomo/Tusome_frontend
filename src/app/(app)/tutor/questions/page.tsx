import type { Metadata } from "next";

import { QuestionBankView } from "@/components/assessments/question-bank-view";

export const metadata: Metadata = {
  title: "Question bank · Tusome",
  description: "Reusable questions for the subjects you teach.",
};

export default function TutorQuestionsPage() {
  return <QuestionBankView />;
}
