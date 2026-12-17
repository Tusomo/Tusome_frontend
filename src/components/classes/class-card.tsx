import { CalendarClock, GraduationCap, MapPin, Users, Video } from "lucide-react";
import type { ReactNode } from "react";

import { ClassStatusBadge } from "@/components/console/status-badge";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { ClassSummary } from "@/lib/api/types";
import { formatClassTime } from "@/lib/format";

type ClassCardProps = {
  classItem: ClassSummary;
  actions?: ReactNode;
  showTutor?: boolean;
};

/** Every class is taught in the in-page Zoom classroom. */
const PROVIDER_LABEL = "Zoom classroom";

/** Schedule card shared by the student, tutor and admin class lists. */
export function ClassCard({ classItem, actions, showTutor = true }: ClassCardProps) {
  const seatsLabel =
    classItem.seats_remaining > 0
      ? `${classItem.seats_remaining} of ${classItem.capacity} seats left`
      : "Class full";

  return (
    <Card className="h-full gap-3">
      <CardHeader className="space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <ClassStatusBadge status={classItem.status} />
          <Badge variant="outline">{classItem.subject.name}</Badge>
          {classItem.level ? (
            <Badge variant="outline">
              <GraduationCap className="size-3" aria-hidden />
              {classItem.level.name}
            </Badge>
          ) : null}
          {classItem.requires_subscription ? (
            <Badge variant="secondary">Subscribers only</Badge>
          ) : (
            <Badge variant="outline">Open class</Badge>
          )}
        </div>
        <CardTitle className="text-base leading-snug">{classItem.title}</CardTitle>
      </CardHeader>

      <CardContent className="space-y-3 text-sm">
        <p className="flex items-start gap-2 text-muted-foreground">
          <CalendarClock className="mt-0.5 size-4 shrink-0" aria-hidden />
          {formatClassTime(classItem.starts_at, classItem.ends_at)}
        </p>
        <p className="flex items-start gap-2 text-muted-foreground">
          <Video className="mt-0.5 size-4 shrink-0" aria-hidden />
          {PROVIDER_LABEL}
          {classItem.topic ? ` · ${classItem.topic.title}` : ""}
        </p>
        {showTutor ? (
          <p className="flex items-start gap-2 text-muted-foreground">
            <MapPin className="mt-0.5 size-4 shrink-0" aria-hidden />
            {classItem.tutor.full_name || classItem.tutor.email}
          </p>
        ) : null}
        <p className="flex items-start gap-2 text-muted-foreground">
          <Users className="mt-0.5 size-4 shrink-0" aria-hidden />
          {seatsLabel}
        </p>
        {classItem.description ? (
          <p className="line-clamp-3 text-muted-foreground">{classItem.description}</p>
        ) : null}
        {actions ? <div className="flex flex-wrap items-center gap-2 pt-1">{actions}</div> : null}
      </CardContent>
    </Card>
  );
}
