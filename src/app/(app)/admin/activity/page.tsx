import type { Metadata } from "next";

import { ActivityView } from "./activity-view";

export const metadata: Metadata = {
  title: "Activity · Tusome",
  description: "Audit trail of platform events.",
};

export default function AdminActivityPage() {
  return <ActivityView />;
}
