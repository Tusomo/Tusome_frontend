import type { Metadata } from "next";

import { StudentClassesView } from "./classes-view";

export const metadata: Metadata = {
  title: "Live classes · Smart Revision",
  description: "Enrol in live revision sessions and join when they start.",
};

export default function StudentClassesPage() {
  return <StudentClassesView />;
}
