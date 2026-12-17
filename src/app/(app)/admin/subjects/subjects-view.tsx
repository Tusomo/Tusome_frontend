"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { BookOpen, Plus, Trash2 } from "lucide-react";
import * as React from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { TopicDialog } from "@/components/academics/topic-dialog";
import { ConfirmDialog } from "@/components/console/confirm-dialog";
import { PageHeader } from "@/components/console/page-header";
import { EmptyBlock, ErrorBlock, LoadingBlock } from "@/components/console/query-state";
import { FormError } from "@/components/forms/form-error";
import { FormField } from "@/components/forms/form-field";
import { SubmitButton } from "@/components/forms/submit-button";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { describeError, toFieldErrors } from "@/lib/api/client";
import type { Subject, Topic } from "@/lib/api/types";
import {
  useCreateSubject,
  useDeleteSubject,
  useDeleteTopic,
  useSubjects,
  useTopics,
  useUpdateSubject,
} from "@/lib/query/academics";
import { subjectSchema, type SubjectValues } from "@/lib/validation/console";


function SubjectDialog({ subject }: { subject?: Subject }) {
  const [open, setOpen] = React.useState(false);
  const create = useCreateSubject();
  const update = useUpdateSubject();

  const form = useForm<SubjectValues>({
    resolver: zodResolver(subjectSchema),
    defaultValues: {
      name: subject?.name ?? "",
      code: subject?.code ?? "",
      description: subject?.description ?? "",
      order: subject?.order ?? 0,
    },
  });

  const pending = create.isPending || update.isPending;

  const onSubmit = form.handleSubmit(async (values) => {
    try {
      if (subject) {
        await update.mutateAsync({ id: subject.id, ...values });
        toast.success("Subject updated.");
      } else {
        await create.mutateAsync(values);
        toast.success("Subject created.");
      }
      setOpen(false);
      form.reset(values);
    } catch (error) {
      const fields = toFieldErrors(error);
      if (fields.name) form.setError("name", { message: fields.name });
      if (fields.code) form.setError("code", { message: fields.code });
      if (Object.keys(fields).length === 0) {
        form.setError("root", { message: describeError(error, "The subject could not be saved.") });
      }
    }
  });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant={subject ? "ghost" : "default"} size={subject ? "sm" : "default"}>
          <Plus className="size-4" aria-hidden />
          {subject ? "Edit" : "New subject"}
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{subject ? `Edit ${subject.name}` : "Create a subject"}</DialogTitle>
          <DialogDescription>
            Subjects group topics; tutors are assigned to subjects they may upload for.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={onSubmit} className="space-y-4" noValidate>
          <FormError message={form.formState.errors.root?.message} title="Could not save" />
          <FormField
            id="subject-name"
            label="Name"
            error={form.formState.errors.name?.message}
            {...form.register("name")}
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              id="subject-code"
              label="Code"
              description="Short code shown in tables."
              error={form.formState.errors.code?.message}
              {...form.register("code")}
            />
            <FormField
              id="subject-order"
              label="Display order"
              type="number"
              min={0}
              max={999}
              error={form.formState.errors.order?.message}
              {...form.register("order", { valueAsNumber: true })}
            />
          </div>
          <div className="space-y-1">
            <label htmlFor="subject-description" className="text-sm font-medium">
              Description
            </label>
            <Textarea
              id="subject-description"
              rows={3}
              {...form.register("description")}
              aria-invalid={Boolean(form.formState.errors.description)}
            />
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
            <SubmitButton pending={pending}>{subject ? "Save changes" : "Create subject"}</SubmitButton>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function TopicList({ subject }: { subject: Subject }) {
  const topics = useTopics({ subject: subject.id, page_size: 100 });
  const remove = useDeleteTopic();

  const handleDelete = (topic: Topic) => {
    remove.mutate(topic.id, {
      onSuccess: () => toast.success(`“${topic.title}” deleted.`),
      onError: (error) =>
        toast.error(describeError(error, "The topic could not be deleted.")),
    });
  };

  if (topics.isPending) return <LoadingBlock rows={3} label="Loading topics" />;

  if (topics.isError) {
    return (
      <ErrorBlock
        message="Topics could not be loaded."
        onRetry={() => topics.refetch()}
      />
    );
  }

  const rows = topics.data?.results ?? [];

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-muted-foreground">
          {rows.length} {rows.length === 1 ? "topic" : "topics"} in {subject.name}
        </p>
        <TopicDialog subjectId={subject.id} subjectName={subject.name} />
      </div>

      {rows.length === 0 ? (
        <EmptyBlock
          icon={BookOpen}
          title="No topics yet"
          description="Add the first topic so tutors know where to file their resources."
        />
      ) : (
        <ul className="divide-y divide-border rounded-lg border border-border">
          {rows.map((topic) => (
            <li
              key={topic.id}
              className="flex items-center justify-between gap-3 px-3 py-2 text-sm"
            >
              <span className="min-w-0">
                <span className="block truncate font-medium">{topic.title}</span>
                <span className="block truncate text-xs text-muted-foreground">
                  {topic.resources_count} resources · order {topic.order}
                </span>
              </span>
              <span className="flex items-center gap-2">
                <Badge variant={topic.is_active ? "secondary" : "outline"}>
                  {topic.is_active ? "Active" : "Hidden"}
                </Badge>
                <ConfirmDialog
                  trigger={
                    <Button variant="ghost" size="icon-sm" aria-label={`Delete ${topic.title}`}>
                      <Trash2 className="size-4" aria-hidden />
                    </Button>
                  }
                  title={`Delete “${topic.title}”?`}
                  description="Topics with resources cannot be deleted. Remove or archive those resources first."
                  confirmLabel="Delete topic"
                  destructive
                  pending={remove.isPending}
                  onConfirm={() => handleDelete(topic)}
                />
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}


export function SubjectsView() {
  const subjects = useSubjects({ page_size: 100 });
  const update = useUpdateSubject();
  const remove = useDeleteSubject();
  const [selectedId, setSelectedId] = React.useState<string | null>(null);

  const rows = subjects.data?.results ?? [];
  const selected = rows.find((row) => row.id === selectedId) ?? rows[0] ?? null;

  const handleDelete = (subject: Subject) => {
    remove.mutate(subject.id, {
      onSuccess: () => toast.success(`“${subject.name}” deleted.`),
      onError: (error) =>
        toast.error(describeError(error, "The subject could not be deleted.")),
    });
  };

  const toggleActive = (subject: Subject) => {
    update.mutate(
      { id: subject.id, is_active: !subject.is_active },
      {
        onSuccess: () =>
          toast.success(
            subject.is_active ? "Subject hidden from students." : "Subject activated.",
          ),
        onError: (error) =>
          toast.error(describeError(error, "The subject could not be updated.")),
      },
    );
  };

  return (
    <div className="space-y-4">
      <PageHeader
        eyebrow="Admin"
        title="Subjects & topics"
        description="Subjects hold topics; topics hold the resources students revise from."
        actions={<SubjectDialog />}
      />

      {subjects.isPending ? <LoadingBlock rows={5} label="Loading subjects" /> : null}

      {subjects.isError ? (
        <ErrorBlock
          message="Subjects could not be loaded."
          onRetry={() => subjects.refetch()}
        />
      ) : null}

      {!subjects.isPending && rows.length === 0 ? (
        <EmptyBlock
          icon={BookOpen}
          title="No subjects yet"
          description="Create your first subject, then add topics beneath it."
          action={<SubjectDialog />}
        />
      ) : null}

      {rows.length > 0 ? (
        <div className="grid gap-4 lg:grid-cols-5">
          <Card className="lg:col-span-3">
            <CardHeader>
              <CardTitle>Subjects</CardTitle>
              <CardDescription>Select a subject to manage its topics.</CardDescription>
            </CardHeader>
            <CardContent>
              <ul className="divide-y divide-border">
                {rows.map((subject) => {
                  const isSelected = selected?.id === subject.id;
                  return (
                    <li key={subject.id} className="py-3">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => setSelectedId(subject.id)}
                          aria-pressed={isSelected}
                          className="min-w-0 flex-1 rounded-md text-left transition-colors hover:text-primary"
                        >
                          <span className="flex items-center gap-2">
                            <span className="truncate font-medium">{subject.name}</span>
                            <Badge variant="outline">{subject.code}</Badge>
                            {subject.is_active ? null : (
                              <Badge variant="secondary">Hidden</Badge>
                            )}
                          </span>
                          <span className="mt-0.5 block text-xs text-muted-foreground">
                            {subject.topics_count} topics · {subject.resources_count} resources
                          </span>
                        </button>

                        <div className="flex items-center gap-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => toggleActive(subject)}
                            disabled={update.isPending}
                          >
                            {subject.is_active ? "Hide" : "Activate"}
                          </Button>
                          <SubjectDialog subject={subject} />
                          <ConfirmDialog
                            trigger={
                              <Button
                                variant="ghost"
                                size="icon-sm"
                                aria-label={`Delete ${subject.name}`}
                              >
                                <Trash2 className="size-4" aria-hidden />
                              </Button>
                            }
                            title={`Delete “${subject.name}”?`}
                            description="Subjects that still have resources cannot be deleted. This action cannot be undone from the console."
                            confirmLabel="Delete subject"
                            destructive
                            pending={remove.isPending}
                            onConfirm={() => handleDelete(subject)}
                          />
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </CardContent>
          </Card>

          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle>{selected ? selected.name : "Topics"}</CardTitle>
              <CardDescription>
                {selected
                  ? "Topics shown to tutors when they upload."
                  : "Choose a subject to see its topics."}
              </CardDescription>
            </CardHeader>
            <CardContent>
              {selected ? (
                <TopicList subject={selected} />
              ) : (
                <p className="text-sm text-muted-foreground">No subject selected.</p>
              )}
            </CardContent>
          </Card>
        </div>
      ) : null}
    </div>
  );
}

