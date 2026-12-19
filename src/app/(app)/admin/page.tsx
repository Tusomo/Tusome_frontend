import type { Metadata } from "next";

import { AdminDashboardView } from "./dashboard-view";

export const metadata: Metadata = {
  title: "Admin · Tusome",
  description: "Platform overview for Tusome administrators.",
};

export default function AdminDashboardPage() {
  return <AdminDashboardView />;
}
