import type { Metadata } from "next";

import { AdminDashboardView } from "./dashboard-view";

export const metadata: Metadata = {
  title: "Admin · Smart Revision",
  description: "Platform overview for Smart Revision administrators.",
};

export default function AdminDashboardPage() {
  return <AdminDashboardView />;
}
