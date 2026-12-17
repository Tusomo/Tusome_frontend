import type { Metadata } from "next";

import { StudentProfileView } from "./profile-view";

export const metadata: Metadata = {
  title: "My studies · Smart Revision",
  description: "Your level and subject preferences.",
};

export default function StudentProfilePage() {
  return <StudentProfileView />;
}
