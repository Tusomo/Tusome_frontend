import type { Metadata } from "next";

import { TutorDashboardView } from "./dashboard-view";

export const metadata: Metadata = {
  title: "Tutor · Tusome",
  description: "Your teaching dashboard.",
};

export default function TutorDashboardPage() {
  return <TutorDashboardView />;
}
