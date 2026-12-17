"use client";

import { ArrowLeft, Settings2 } from "lucide-react";
import Link from "next/link";
import { toast } from "sonner";

import { PageHeader } from "@/components/console/page-header";
import { ErrorBlock, LoadingBlock } from "@/components/console/query-state";
import { CalendarSection } from "@/components/timetables/config-calendar-section";
import { CurriculumSection } from "@/components/timetables/config-curriculum-section";
import { ResourcesSection } from "@/components/timetables/config-resources-section";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { describeError } from "@/lib/api/client";
import { useLevels, useSubjects } from "@/lib/query/academics";
import { useUsers } from "@/lib/query/accounts";
import { useTeachingDays, useUpdateTeachingDay } from "@/lib/query/timetables";

/** Everything the builder depends on: term calendar, periods, rooms and staffing. */
export function TimetableSettingsView() {
  const days = useTeachingDays();
  const updateDay = useUpdateTeachingDay();

  const levels = useLevels();
  const subjects = useSubjects({ page_size: 100, is_active: "true", ordering: "name" });
  const teachers = useUsers({
    role: "tutor",
    is_active: "true",
    page_size: 100,
    ordering: "first_name",
  });

  function toggleDay(id: string, isActive: boolean) {
    updateDay.mutate(
      { id, is_active: isActive },
      {
        onError: (error) =>
          toast.error(describeError(error, "The teaching day could not be changed.")),
      },
    );
  }

  const options = {
    levels: (levels.data ?? []).map((level) => ({ id: level.id, name: level.name })),
    subjects: (subjects.data?.results ?? []).map((subject) => ({
      id: subject.id,
      name: subject.name,
    })),
    teachers: (teachers.data?.results ?? []).map((teacher) => ({
      id: teacher.id,
      full_name: teacher.full_name || teacher.email,
    })),
  };

  const optionsReady =
    options.levels.length > 0 || options.subjects.length > 0 || options.teachers.length > 0;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Admin"
        title="Timetable configuration"
        description="The term calendar, the teaching days, the periods and rooms, and who teaches what. The builder reads all of it."
        actions={
          <Button asChild variant="ghost">
            <Link href="/admin/timetables">
              <ArrowLeft className="size-4" aria-hidden />
              Timetables
            </Link>
          </Button>
        }
      />

      <Card>
        <CardHeader>
          <CardTitle>Teaching days</CardTitle>
          <CardDescription>
            Weekdays the school runs lessons on. Changes apply to every class straight away.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {days.isPending ? <LoadingBlock rows={2} label="Loading the teaching days" /> : null}
          {days.isError ? (
            <ErrorBlock
              message="We could not load the teaching days."
              onRetry={() => days.refetch()}
            />
          ) : null}
          {days.data && days.data.length > 0 ? (
            <ul className="divide-y divide-border">
              {days.data.map((day) => (
                <li key={day.id} className="flex items-center justify-between gap-3 py-2">
                  <p className="text-sm">{day.label}</p>
                  <Switch
                    id={`teaching-day-${day.id}`}
                    aria-label={`Teach on ${day.label}`}
                    checked={day.is_active}
                    disabled={updateDay.isPending}
                    onCheckedChange={(checked) => toggleDay(day.id, checked)}
                  />
                </li>
              ))}
            </ul>
          ) : null}
        </CardContent>
      </Card>

      {levels.isError || subjects.isError || teachers.isError ? (
        <ErrorBlock
          message="We could not load the classes, subjects and tutors that the pickers need."
          onRetry={() => {
            void levels.refetch();
            void subjects.refetch();
            void teachers.refetch();
          }}
        />
      ) : null}

      <Tabs defaultValue="calendar" className="gap-4">
        <TabsList>
          <TabsTrigger value="calendar">Terms</TabsTrigger>
          <TabsTrigger value="periods">Periods &amp; rooms</TabsTrigger>
          <TabsTrigger value="curriculum">Curriculum</TabsTrigger>
        </TabsList>
        <TabsContent value="calendar">
          <CalendarSection />
        </TabsContent>
        <TabsContent value="periods">
          <ResourcesSection />
        </TabsContent>
        <TabsContent value="curriculum">
          {levels.isPending || subjects.isPending || teachers.isPending ? (
            <Card>
              <CardContent className="py-4">
                <LoadingBlock rows={3} label="Loading classes, subjects and tutors" />
              </CardContent>
            </Card>
          ) : optionsReady ? (
            <CurriculumSection options={options} />
          ) : (
            <Card>
              <CardContent className="space-y-3 py-10 text-sm text-muted-foreground">
                <p className="flex items-center gap-2">
                  <Settings2 className="size-4" aria-hidden />
                  Add at least one class, subject or tutor before linking them here.
                </p>
                <div className="flex flex-wrap gap-2">
                  <Button asChild variant="outline" size="sm">
                    <Link href="/admin/levels">Classes</Link>
                  </Button>
                  <Button asChild variant="outline" size="sm">
                    <Link href="/admin/subjects">Subjects</Link>
                  </Button>
                  <Button asChild variant="outline" size="sm">
                    <Link href="/admin/tutors">Tutors</Link>
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
