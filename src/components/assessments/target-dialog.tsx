"use client";

import { Target, X } from "lucide-react";
import * as React from "react";
import { toast } from "sonner";

import { SelectField } from "@/components/forms/select-field";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { describeError } from "@/lib/api/client";
import type { AssessmentDetail } from "@/lib/api/types";
import { useClasses } from "@/lib/query/classes";
import { useAddTarget, useRemoveTarget } from "@/lib/query/assessments";
import { useLevels } from "@/lib/query/academics";

/** Chooses who must sit the assessment: everyone, a level, or one class. */
export function TargetDialog({ assessment }: { assessment: AssessmentDetail }) {
  const [open, setOpen] = React.useState(false);
  const [scope, setScope] = React.useState<"level" | "class">("level");
  const [value, setValue] = React.useState("");
  const classes = useClasses({ mine: true, page_size: 50 });
  const levels = useLevels();
  const addTarget = useAddTarget();
  const removeTarget = useRemoveTarget();

  const hasTargets = assessment.targets.length > 0;

  function handleAdd() {
    if (!value) {
      toast.error(scope === "level" ? "Choose a level." : "Choose a class.");
      return;
    }
    addTarget.mutate(
      {
        assessmentId: assessment.id,
        ...(scope === "level" ? { academic_level: value } : { online_class: value }),
      },
      {
        onSuccess: () => {
          toast.success("Audience updated.");
          setValue("");
        },
        onError: (error) => toast.error(describeError(error, "The audience could not be saved.")),
      },
    );
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          <Target className="size-4" aria-hidden />
          Audience ({assessment.targets.length})
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Who sits this assessment?</DialogTitle>
          <DialogDescription>
            With no targets, every student can see it. Add a level or a class to narrow it down.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          <SelectField
            id="target-scope"
            label="Target by"
            value={scope}
            onValueChange={(next) => {
              setScope(next as "level" | "class");
              setValue("");
            }}
            options={[
              { value: "level", label: "Academic level" },
              { value: "class", label: "A class I teach" },
            ]}
          />
          {scope === "level" ? (
            <SelectField
              id="target-level"
              label="Level"
              value={value}
              onValueChange={setValue}
              options={(levels.data ?? []).map((level) => ({
                value: level.slug,
                label: level.name,
              }))}
              placeholder="Choose a level"
            />
          ) : (
            <SelectField
              id="target-class"
              label="Class"
              value={value}
              onValueChange={setValue}
              options={(classes.data?.results ?? []).map((item) => ({
                value: item.id,
                label: item.title,
              }))}
              placeholder="Choose one of your classes"
            />
          )}
          <Button onClick={handleAdd} disabled={addTarget.isPending}>
            Add target
          </Button>
        </div>

        <div className="space-y-2 border-t border-border pt-3">
          <p className="text-sm font-medium">Current audience</p>
          {hasTargets ? (
            <ul className="space-y-2">
              {assessment.targets.map((target) => (
                <li
                  key={target.id}
                  className="flex items-center justify-between gap-2 rounded-md border border-border px-3 py-2 text-sm"
                >
                  <span>
                    {target.student
                      ? target.student.full_name
                      : target.academic_level_label || target.online_class_title}
                  </span>
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label="Remove target"
                    onClick={() =>
                      removeTarget.mutate(
                        { assessmentId: assessment.id, targetId: target.id },
                        {
                          onSuccess: () => toast.success("Target removed."),
                          onError: (error) =>
                            toast.error(describeError(error, "The target could not be removed.")),
                        },
                      )
                    }
                  >
                    <X className="size-4" aria-hidden />
                  </Button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">
              Open to every student who can see the subject.
            </p>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>
            Done
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
