import type { Metadata } from "next";

import { MarkingCentreView } from "@/components/marking/marking-centre-view";

export const metadata: Metadata = {
  title: "Marking centre · Smart Revision",
  description: "Every submission on the platform that is waiting to be marked.",
};

export default function AdminMarkingPage() {
  return <MarkingCentreView basePath="/admin/marking" />;
}
