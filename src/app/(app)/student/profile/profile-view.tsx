"use client";

import { Save, UserCog } from "lucide-react";
import * as React from "react";
import { toast } from "sonner";

import { ErrorBlock, LoadingBlock } from "@/components/console/query-state";
import { SelectField } from "@/components/forms/select-field";
import { StudentPageHero } from "@/components/student/student-page-hero";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { describeError } from "@/lib/api/client";
import type { StudentProfile, SubjectOption } from "@/lib/api/types";
import { useStudentProfile, useUpdateStudentProfile } from "@/lib/query/accounts";
import { useLevels, useSubjectOptions } from "@/lib/query/academics";
import { cn } from "@/lib/utils";

export function StudentProfileView() {
  const profile = useStudentProfile();
  const subjects = useSubjectOptions();
  const levels = useLevels();

  if (profile.isPending || subjects.isPending || levels.isPending) {
    return (
      <div className="space-y-4">
        <StudentPageHero eyebrow="Student" title="My studies" icon={UserCog} />
        <LoadingBlock rows={3} label="Loading your profile" />
      </div>
    );
  }

  if (profile.isError || !profile.data) {
    return (
      <div className="space-y-4">
        <StudentPageHero eyebrow="Student" title="My studies" icon={UserCog} />
        <ErrorBlock
          message="Your profile could not be loaded."
          onRetry={() => profile.refetch()}
        />
      </div>
    );
  }

  return (
    <PreferencesForm
      profile={profile.data}
      subjectOptions={subjects.data ?? []}
      levelOptions={(levels.data ?? []).map((level) => ({
        value: level.slug,
        label: level.name,
      }))}
    />
  );
}

function PreferencesForm({
  profile,
  subjectOptions,
  levelOptions,
}: {
  profile: StudentProfile;
  subjectOptions: SubjectOption[];
  levelOptions: { value: string; label: string }[];
}) {
  const update = useUpdateStudentProfile();
  const [level, setLevel] = React.useState<string>(profile.academic_level);
  const [selected, setSelected] = React.useState<string[]>(
    profile.subjects.map((subject) => subject.id),
  );

  const toggle = (id: string) => {
    setSelected((current) =>
      current.includes(id) ? current.filter((item) => item !== id) : [...current, id],
    );
  };

  const save = () => {
    update.mutate(
      { academic_level: level, subject_ids: selected },
      {
        onSuccess: () => toast.success("Your study preferences are saved."),
        onError: (error) =>
          toast.error(describeError(error, "Your preferences could not be saved.")),
      },
    );
  };

  return (
    <div className="space-y-4">
      <StudentPageHero
        eyebrow="Student"
        title="My studies"
        description="Your level and subjects drive the resources we highlight for you."
        icon={UserCog}
        stats={[
          {
            label: "Academic level",
            value: levelOptions.find((option) => option.value === level)?.label ?? "Not set",
          },
          {
            label: "Subjects selected",
            value: `${selected.length} of ${subjectOptions.length}`,
          },
        ]}
        actions={
          <Button
            onClick={save}
            disabled={update.isPending}
            className="bg-brand-gold text-sr-on-accent hover:bg-brand-gold/90"
          >
            <Save className="size-4" aria-hidden />
            {update.isPending ? "Saving…" : "Save preferences"}
          </Button>
        }
      />

      <Card>
        <CardHeader>
          <CardTitle>Academic level</CardTitle>
          <CardDescription>Choose the class you are currently revising for.</CardDescription>
        </CardHeader>
        <CardContent className="max-w-sm">
          <SelectField
            id="student-level"
            label="Level"
            value={level}
            options={levelOptions}
            onValueChange={setLevel}
            placeholder={levelOptions.length === 0 ? "No levels configured" : undefined}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Subjects</CardTitle>
          <CardDescription>
            Select every subject you want recommended material for.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {subjectOptions.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No subjects are available yet — an administrator has not created any.
            </p>
          ) : (
            <fieldset>
              <legend className="sr-only">Subjects</legend>
              <ul className="grid gap-2 sm:grid-cols-2">
                {subjectOptions.map((subject) => (
                  <li key={subject.id}>
                    <label
                      className={cn(
                        "flex cursor-pointer items-center gap-3 rounded-md border p-3 text-sm transition-colors",
                        selected.includes(subject.id)
                          ? "border-primary/40 bg-primary/5"
                          : "border-border hover:bg-muted/40",
                      )}
                    >
                      <Checkbox
                        checked={selected.includes(subject.id)}
                        onCheckedChange={() => toggle(subject.id)}
                      />
                      <span className="flex-1">{subject.name}</span>
                      <span className="text-xs text-muted-foreground">{subject.code}</span>
                    </label>
                  </li>
                ))}
              </ul>
            </fieldset>
          )}
          <p className="mt-3 text-xs text-muted-foreground">
            {selected.length} of {subjectOptions.length} subjects selected.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
