"use client";

import { BookOpen, GraduationCap } from "lucide-react";

import { EmptyBlock, ErrorBlock, LoadingBlock } from "@/components/console/query-state";
import {
  ClassSubjectDialog,
  DeleteResourceButton,
  TeachingAssignmentDialog,
  type PickerOptions,
} from "@/components/timetables/config-dialogs";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  useClassSubjects,
  useDeleteClassSubject,
  useDeleteTeachingAssignment,
  useTeachingAssignments,
} from "@/lib/query/timetables";

/** Class-subject links and the tutor assigned to each of them. */
export function CurriculumSection({ options }: { options: PickerOptions }) {
  const links = useClassSubjects({ page_size: 50 });
  const assignments = useTeachingAssignments({ page_size: 50 });
  const deleteLink = useDeleteClassSubject();
  const deleteAssignment = useDeleteTeachingAssignment();

  const linkRows = links.data?.results ?? [];
  const assignmentRows = assignments.data?.results ?? [];

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1.5">
              <CardTitle>Class subjects</CardTitle>
              <CardDescription>
                Which subjects a class studies, and how many periods a week it gets.
              </CardDescription>
            </div>
            <ClassSubjectDialog levels={options.levels} subjects={options.subjects} />
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {links.isPending ? <LoadingBlock rows={3} label="Loading class subjects" /> : null}
          {links.isError ? (
            <ErrorBlock
              message="We could not load the class subjects."
              onRetry={() => links.refetch()}
            />
          ) : null}
          {!links.isPending && !links.isError && linkRows.length === 0 ? (
            <EmptyBlock
              icon={BookOpen}
              title="No class subjects yet"
              description="Link a class to a subject before placing its lessons on a timetable."
            />
          ) : null}
          {linkRows.length > 0 ? (
            <ul className="divide-y divide-border">
              {linkRows.map((link) => (
                <li
                  key={link.id}
                  className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                >
                  <div className="min-w-0 space-y-0.5">
                    <p className="flex flex-wrap items-center gap-2 text-sm font-medium">
                      {link.level.name}
                      <span className="font-normal text-muted-foreground">
                        · {link.subject.name}
                      </span>
                      {link.is_active ? null : <Badge variant="secondary">Inactive</Badge>}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {link.weekly_periods} period{link.weekly_periods === 1 ? "" : "s"} a week
                    </p>
                  </div>
                  <div className="flex items-center gap-1">
                    <ClassSubjectDialog
                      link={link}
                      levels={options.levels}
                      subjects={options.subjects}
                    />
                    <DeleteResourceButton
                      label={`${link.level.name} ${link.subject.name}`}
                      title={`Unlink ${link.subject.name} from ${link.level.name}?`}
                      description="Links still used by a live timetable cannot be removed — deactivate this one instead."
                      pending={deleteLink.isPending && deleteLink.variables === link.id}
                      onConfirm={() => deleteLink.mutateAsync(link.id)}
                    />
                  </div>
                </li>
              ))}
            </ul>
          ) : null}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1.5">
              <CardTitle>Teaching assignments</CardTitle>
              <CardDescription>
                Who teaches a subject to a class. The builder warns when the same tutor is in two
                rooms at once.
              </CardDescription>
            </div>
            <TeachingAssignmentDialog
              levels={options.levels}
              subjects={options.subjects}
              teachers={options.teachers}
            />
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {assignments.isPending ? <LoadingBlock rows={3} label="Loading assignments" /> : null}
          {assignments.isError ? (
            <ErrorBlock
              message="We could not load the teaching assignments."
              onRetry={() => assignments.refetch()}
            />
          ) : null}
          {!assignments.isPending && !assignments.isError && assignmentRows.length === 0 ? (
            <EmptyBlock
              icon={GraduationCap}
              title="No teaching assignments yet"
              description="Assign a tutor to a class subject so lessons can name the teacher."
            />
          ) : null}
          {assignmentRows.length > 0 ? (
            <ul className="divide-y divide-border">
              {assignmentRows.map((assignment) => (
                <li
                  key={assignment.id}
                  className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                >
                  <div className="min-w-0 space-y-0.5">
                    <p className="flex flex-wrap items-center gap-2 text-sm font-medium">
                      {assignment.level.name} · {assignment.subject.name}
                      {assignment.is_active ? null : <Badge variant="secondary">Inactive</Badge>}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {assignment.teacher.full_name || assignment.teacher.email}
                    </p>
                  </div>
                  <div className="flex items-center gap-1">
                    <TeachingAssignmentDialog
                      assignment={assignment}
                      levels={options.levels}
                      subjects={options.subjects}
                      teachers={options.teachers}
                    />
                    <DeleteResourceButton
                      label={`${assignment.level.name} ${assignment.subject.name} assignment`}
                      title="Remove this assignment?"
                      description="Assignments still used by a live timetable cannot be removed — deactivate this one instead."
                      pending={
                        deleteAssignment.isPending && deleteAssignment.variables === assignment.id
                      }
                      onConfirm={() => deleteAssignment.mutateAsync(assignment.id)}
                    />
                  </div>
                </li>
              ))}
            </ul>
          ) : null}
        </CardContent>
      </Card>
    </div>
  );
}
