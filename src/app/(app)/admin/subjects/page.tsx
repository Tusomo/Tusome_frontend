import type { Metadata } from "next";

import { SubjectsView } from "./subjects-view";

export const metadata: Metadata = {
  title: "Subjects · Smart Revision",
  description: "Manage the subject and topic taxonomy.",
};

export default function AdminSubjectsPage() {
  return <SubjectsView />;
}
