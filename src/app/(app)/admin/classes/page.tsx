import type { Metadata } from "next";

import { ClassManagementView } from "@/components/classes/class-management-view";
import type { ZoomConnectOutcome } from "@/components/classes/zoom-hosts-card";

export const metadata: Metadata = {
  title: "Classes · Smart Revision",
  description: "Schedule live classes and track attendance.",
};

type AdminClassesPageProps = {
  searchParams: Promise<{ zoom?: string; email?: string; reason?: string }>;
};

/** The Zoom OAuth callback redirects back here with `?zoom=connected|failed`. */
export default async function AdminClassesPage({ searchParams }: AdminClassesPageProps) {
  const { zoom, email = "", reason = "" } = await searchParams;
  const zoomOutcome: ZoomConnectOutcome =
    zoom === "connected" || zoom === "failed" ? { outcome: zoom, email, reason } : null;

  return <ClassManagementView scope="admin" zoomOutcome={zoomOutcome} />;
}
