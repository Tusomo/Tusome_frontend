import type { Metadata } from "next";

import { TutorDashboardView } from "./dashboard-view";

export const metadata: Metadata = {
  title: "Tutor · Smart Revision",
  description: "Your teaching dashboard.",
};

export default function TutorDashboardPage() {
  return <TutorDashboardView />;
}
