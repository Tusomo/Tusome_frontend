"use client";

import { useClass } from "@/lib/query/classes";

import { ClassEditDialog } from "./class-form-dialog";

/** Fetches the full detail (including the safe meeting state) before editing. */
export function ClassEditButton({ classId }: { classId: string }) {
  const { data } = useClass(classId);

  if (!data || data.status !== "scheduled") return null;
  return <ClassEditDialog classItem={data} />;
}
