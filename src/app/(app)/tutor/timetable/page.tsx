import type { Metadata } from "next";

import { PersonalTimetableView } from "@/components/timetables/personal-timetable-view";

export const metadata: Metadata = {
  title: "Timetable · Tusome",
  description: "The lessons you teach in the current published timetable.",
};

export default function TutorTimetablePage() {
  return (
    <PersonalTimetableView
      eyebrow="Tutor"
      title="My timetable"
      description="The lessons assigned to you in the current term, as published by the school."
    />
  );
}
