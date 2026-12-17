import type { Metadata } from "next";

import { ReportsView } from "./reports-view";

export const metadata: Metadata = {
  title: "Reports · Smart Revision",
  description: "Collected and pending payment totals.",
};

export default function AdminReportsPage() {
  return <ReportsView />;
}
