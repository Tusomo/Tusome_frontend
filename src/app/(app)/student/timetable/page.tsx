import type { Metadata } from "next";

import { PersonalTimetableView } from "@/components/timetables/personal-timetable-view";

export const metadata: Metadata = {
  title: "Timetable · Smart Revision",
  description: "Your published weekly lesson timetable.",
};

export default function StudentTimetablePage() {
  return (
    <PersonalTimetableView
      eyebrow="Student"
      title="My timetable"
      description="The weekly lessons for your class in the current term, as published by your school."
    />
  );
}
