import type { Metadata } from "next";

import { LevelsView } from "./levels-view";

export const metadata: Metadata = {
  title: "Class levels · Smart Revision",
  description: "Manage the class levels students, assessments and classes are grouped by.",
};

export default function AdminLevelsPage() {
  return <LevelsView />;
}
