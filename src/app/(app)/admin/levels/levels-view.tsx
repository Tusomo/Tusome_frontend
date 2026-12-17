"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Layers, Pencil, Plus, Trash2 } from "lucide-react";
import * as React from "react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";

import { ConfirmDialog } from "@/components/console/confirm-dialog";
import { type Column, DataTable } from "@/components/console/data-table";
import { PageHeader } from "@/components/console/page-header";
import { EmptyBlock, ErrorBlock, LoadingBlock } from "@/components/console/query-state";
import { FormError } from "@/components/forms/form-error";
import { FormField } from "@/components/forms/form-field";
import { SubmitButton } from "@/components/forms/submit-button";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { describeError, toFieldErrors } from "@/lib/api/client";
import type { Level } from "@/lib/api/types";
import {
  useCreateLevel,
  useDeleteLevel,
  useLevels,
  useUpdateLevel,
} from "@/lib/query/academics";
import { levelSchema, type LevelValues } from "@/lib/validation/console";

function LevelDialog({ level }: { level?: Level }) {
  const [open, setOpen] = React.useState(false);
  const create = useCreateLevel();
  const update = useUpdateLevel();

  const form = useForm<LevelValues>({
    resolver: zodResolver(levelSchema),
    defaultValues: {
      name: level?.name ?? "",
      description: level?.description ?? "",
      order: level?.order ?? 0,
      is_active: level?.is_active ?? true,
    },
  });

  const pending = create.isPending || update.isPending;

  const onSubmit = form.handleSubmit(async (values) => {
    try {
      if (level) {
        await update.mutateAsync({ id: level.id, ...values });
        toast.success("Level updated.");
      } else {
        await create.mutateAsync(values);
        toast.success("Level created.");
      }
      setOpen(false);
      form.reset(values);
    } catch (error) {
      const fields = toFieldErrors(error);
      if (fields.name) form.setError("name", { message: fields.name });
      if (fields.order) form.setError("order", { message: fields.order });
      if (Object.keys(fields).length === 0) {
        form.setError("root", {
          message: describeError(error, "The level could not be saved."),
        });
      }
    }
  });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant={level ? "ghost" : "default"} size={level ? "icon-sm" : "default"}>
          {level ? (
            <>
              <Pencil className="size-4" aria-hidden />
              <span className="sr-only">Edit {level.name}</span>
            </>
          ) : (
            <>
              <Plus className="size-4" aria-hidden />
              New level
            </>
          )}
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{level ? `Edit ${level.name}` : "Create a class level"}</DialogTitle>
          <DialogDescription>
            Students pick a level during onboarding. Renaming is safe: records keep referring to
            the level by its slug.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={onSubmit} className="space-y-4" noValidate>
          <FormError message={form.formState.errors.root?.message} title="Could not save" />
          <FormField
            id="level-name"
            label="Name"
            description="Shown to students, e.g. S1 or Grade 7."
            error={form.formState.errors.name?.message}
            {...form.register("name")}
          />
          <FormField
            id="level-order"
            label="Display order"
            description="Lower numbers appear first."
            type="number"
            min={0}
            max={999}
            error={form.formState.errors.order?.message}
            {...form.register("order", { valueAsNumber: true })}
          />
          <div className="space-y-1">
            <label htmlFor="level-description" className="text-sm font-medium">
              Description
            </label>
            <Textarea
              id="level-description"
              rows={2}
              placeholder="Optional note for other administrators."
              {...form.register("description")}
              aria-invalid={Boolean(form.formState.errors.description)}
            />
            {form.formState.errors.description ? (
              <p className="text-sm text-destructive">
                {form.formState.errors.description.message}
              </p>
            ) : null}
          </div>
          <div className="flex items-center justify-between gap-4 rounded-lg border border-border p-3">
            <div className="space-y-0.5">
              <label htmlFor="level-active" className="text-sm font-medium">
                Visible to students
              </label>
              <p className="text-sm text-muted-foreground">
                Hidden levels stay on existing records but cannot be picked.
              </p>
            </div>
            <Controller
              control={form.control}
              name="is_active"
              render={({ field }) => (
                <Switch
                  id="level-active"
                  checked={field.value}
                  onCheckedChange={field.onChange}
                  onBlur={field.onBlur}
                />
              )}
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <SubmitButton pending={pending}>
              {level ? "Save changes" : "Create level"}
            </SubmitButton>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function LevelsView() {
  // Managers also see retired levels so they can bring them back.
  const levels = useLevels({ is_active: "" });
  const update = useUpdateLevel();
  const remove = useDeleteLevel();

  const rows = levels.data ?? [];

  const toggleActive = (level: Level) => {
    update.mutate(
      { id: level.id, is_active: !level.is_active },
      {
        onSuccess: () =>
          toast.success(level.is_active ? "Level hidden from students." : "Level activated."),
        onError: (error) =>
          toast.error(describeError(error, "The level could not be updated.")),
      },
    );
  };

  const handleDelete = (level: Level) => {
    remove.mutate(level.id, {
      onSuccess: () => toast.success(`“${level.name}” deleted.`),
      onError: (error) => toast.error(describeError(error, "The level could not be deleted.")),
    });
  };

  const columns: Column<Level>[] = [
    {
      key: "name",
      header: "Level",
      cell: (level) => (
        <div className="space-y-0.5">
          <span className="flex items-center gap-2 font-medium">
            {level.name}
            <Badge variant="outline">{level.slug}</Badge>
          </span>
          {level.description ? (
            <span className="block text-xs text-muted-foreground">{level.description}</span>
          ) : null}
        </div>
      ),
    },
    {
      key: "students",
      header: "Students",
      cell: (level) => <span className="tabular-nums">{level.students_count}</span>,
    },
    {
      key: "order",
      header: "Order",
      cell: (level) => <span className="tabular-nums">{level.order}</span>,
    },
    {
      key: "status",
      header: "Status",
      cell: (level) =>
        level.is_active ? (
          <Badge variant="secondary">Active</Badge>
        ) : (
          <Badge variant="outline">Hidden</Badge>
        ),
    },
    {
      key: "actions",
      header: "",
      className: "text-right",
      cell: (level) => (
        <div className="flex items-center justify-end gap-1">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => toggleActive(level)}
            disabled={update.isPending}
          >
            {level.is_active ? "Hide" : "Activate"}
          </Button>
          <LevelDialog level={level} />
          <ConfirmDialog
            trigger={
              <Button variant="ghost" size="icon-sm" aria-label={`Delete ${level.name}`}>
                <Trash2 className="size-4" aria-hidden />
              </Button>
            }
            title={`Delete “${level.name}”?`}
            description="Levels that students, classes or assessments still point at cannot be deleted — hide them instead. Deleting is permanent."
            confirmLabel="Delete level"
            destructive
            pending={remove.isPending}
            onConfirm={() => handleDelete(level)}
          />
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        eyebrow="Admin"
        title="Class levels"
        description="Levels group students, assessments and classes. Students pick one when they finish onboarding."
        actions={<LevelDialog />}
      />

      {levels.isPending ? <LoadingBlock rows={4} label="Loading levels" /> : null}

      {levels.isError ? (
        <ErrorBlock message="Levels could not be loaded." onRetry={() => levels.refetch()} />
      ) : null}

      {!levels.isPending && !levels.isError && rows.length === 0 ? (
        <EmptyBlock
          icon={Layers}
          title="No levels yet"
          description="Add the classes your school teaches, for example S1 through S4."
          action={<LevelDialog />}
        />
      ) : null}

      {rows.length > 0 ? (
        <DataTable
          rows={rows}
          getRowKey={(level) => level.id}
          caption="Class levels"
          columns={columns}
        />
      ) : null}
    </div>
  );
}

