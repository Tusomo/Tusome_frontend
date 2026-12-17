"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Pencil, Plus } from "lucide-react";
import * as React from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { FormError } from "@/components/forms/form-error";
import { FormField } from "@/components/forms/form-field";
import { SubmitButton } from "@/components/forms/submit-button";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { describeError, toFieldErrors } from "@/lib/api/client";
import type { Topic } from "@/lib/api/types";
import { useCreateTopic, useUpdateTopic } from "@/lib/query/academics";
import { topicSchema, type TopicValues } from "@/lib/validation/console";

/**
 * Add a topic to one subject, or edit one that already exists.
 *
 * Administrators and the tutors assigned to the subject may both use it: the API
 * decides who may author or rename a topic, and its refusal is shown inline.
 * Editing never moves the topic to another subject — that would silently
 * re-file every resource and class that points at it.
 */
export function TopicDialog({
  subjectId,
  subjectName,
  topic,
  onSaved,
  label,
}: {
  subjectId: string;
  /** Shown in the copy so the dialog names the subject it adds to. */
  subjectName?: string;
  /** Pass an existing topic to edit it instead of creating a new one. */
  topic?: Topic;
  /** Called with the saved topic, e.g. to select it straight away. */
  onSaved?: (topic: Topic) => void;
  label?: string;
}) {
  const isEdit = Boolean(topic);
  const [open, setOpen] = React.useState(false);
  const create = useCreateTopic();
  const update = useUpdateTopic();
  const pending = create.isPending || update.isPending;
  const form = useForm<TopicValues>({
    resolver: zodResolver(topicSchema),
    defaultValues: {
      title: topic?.title ?? "",
      description: topic?.description ?? "",
      order: topic?.order ?? 0,
    },
  });

  const onSubmit = form.handleSubmit(async (values) => {
    try {
      const saved = topic
        ? await update.mutateAsync({ id: topic.id, ...values })
        : await create.mutateAsync({ subject: subjectId, ...values });
      toast.success(topic ? "Topic updated." : "Topic added.");
      setOpen(false);
      if (!topic) form.reset({ title: "", description: "", order: 0 });
      onSaved?.(saved);
    } catch (error) {
      const fields = toFieldErrors(error);
      if (fields.title) form.setError("title", { message: fields.title });
      if (Object.keys(fields).length === 0) {
        form.setError("root", { message: describeError(error, "The topic could not be saved.") });
      }
    }
  });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button type="button" size="sm" variant="outline">
          {isEdit ? <Pencil className="size-4" aria-hidden /> : <Plus className="size-4" aria-hidden />}
          {label ?? (isEdit ? "Edit" : "Add topic")}
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{isEdit ? "Edit this topic" : "Add a topic"}</DialogTitle>
          <DialogDescription>
            {isEdit
              ? `Rename or re-order ${topic?.title}. It stays inside ${subjectName ?? "its subject"}.`
              : subjectName
                ? `Topics group the material and classes for ${subjectName}. Keep them specific.`
                : "Topics group the material and classes for a subject. Keep them specific."}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={onSubmit} className="space-y-4" noValidate>
          <FormError message={form.formState.errors.root?.message} title="Could not save" />
          <FormField
            id="topic-title"
            label="Title"
            error={form.formState.errors.title?.message}
            {...form.register("title")}
          />
          <FormField
            id="topic-order"
            label="Display order"
            type="number"
            min={0}
            max={999}
            error={form.formState.errors.order?.message}
            {...form.register("order", { valueAsNumber: true })}
          />
          <div className="space-y-1">
            <Label htmlFor="topic-description">Description</Label>
            <Textarea id="topic-description" rows={3} {...form.register("description")} />
            {form.formState.errors.description ? (
              <p className="text-sm text-destructive">
                {form.formState.errors.description.message}
              </p>
            ) : null}
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <SubmitButton pending={pending}>{isEdit ? "Save changes" : "Add topic"}</SubmitButton>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
