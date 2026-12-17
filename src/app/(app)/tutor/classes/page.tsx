import type { Metadata } from "next";

import { ClassManagementView } from "@/components/classes/class-management-view";

export const metadata: Metadata = {
  title: "My classes · Smart Revision",
  description: "Schedule live sessions and record attendance.",
};

/** Tutors book every class on the shared Zoom host pool managed by an admin. */
export default function TutorClassesPage() {
  return <ClassManagementView scope="tutor" />;
}
