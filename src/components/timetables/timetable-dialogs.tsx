"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { CalendarDays, PencilLine, Plus } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import * as React from "react";
import { useForm, type FieldValues, type Path, type UseFormReturn } from "react-hook-form";
import { toast } from "sonner";

import { FormError } from "@/components/forms/form-error";
import { FormField } from "@/components/forms/form-field";
import { SelectField } from "@/components/forms/select-field";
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
import type { TimetableDetail } from "@/lib/api/types";
import { formatDate } from "@/lib/format";
import {
  useCreateTimetable,
  useTimetableOptions,
  useUpdateTimetable,
  type TimetableDetailsInput,
  type TimetableInput,
} from "@/lib/query/timetables";
import {
  timetableDetailsSchema,
  timetableSchema,
  type TimetableDetailsValues,
  type TimetableValues,
} from "@/lib/validation/timetables";

const CREATE_KEYS = ["term", "name", "notes"] as const;
const DETAIL_KEYS = ["name", "notes"] as const;

function applyServerErrors<T extends FieldValues>(
  form: UseFormReturn<T>,
  error: unknown,
  keys: readonly Path<T>[],
  fallback: string,
) {
  const fields = toFieldErrors(error);
  keys.forEach((key) => {
    const message = fields[String(key)];
    if (message) form.setError(key, { type: "server", message });
  });
  if (Object.keys(fields).length === 0) {
    form.setError("root", { message: describeError(error, fallback) });
  }
}

type TimetableFormProps = {
  form: UseFormReturn<TimetableValues>;
  onSubmit: () => void;
  pending: boolean;
  onCancel: () => void;
  terms: { value: string; label: string }[];
};

function TimetableFormBody({ form, onSubmit, pending, onCancel, terms }: TimetableFormProps) {
  return (
    <form onSubmit={onSubmit} className="space-y-4" noValidate>
      <FormError message={form.formState.errors.root?.message} title="Could not save" />

      <SelectField
        id="timetable-term"
        label="Term"
        value={form.watch("term")}
        onValueChange={(value) => form.setValue("term", value, { shouldValidate: true })}
        options={terms}
        placeholder="Choose a term"
        error={form.formState.errors.term?.message}
      />

      <FormField
        id="timetable-name"
        label="Label (optional)"
        description="Leave blank to use the term name; a version number is always appended."
        error={form.formState.errors.name?.message}
        {...form.register("name")}
      />

      <div className="space-y-1">
        <Label htmlFor="timetable-notes">Notes</Label>
        <Textarea
          id="timetable-notes"
          rows={3}
          placeholder="Anything tutors should know about this version."
          {...form.register("notes")}
        />
        {form.formState.errors.notes ? (
          <p className="text-sm text-destructive">{form.formState.errors.notes.message}</p>
        ) : null}
      </div>

      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <SubmitButton pending={pending}>Create draft</SubmitButton>
      </div>
    </form>
  );
}

/** Starts a new draft timetable for a term. */
export function TimetableCreateDialog() {
  const [open, setOpen] = React.useState(false);
  const router = useRouter();
  const options = useTimetableOptions();
  const create = useCreateTimetable();
  const form = useForm<TimetableValues>({
    resolver: zodResolver(timetableSchema),
    defaultValues: { term: "", name: "", notes: "" },
  });

  const currentTerm = options.data?.current_term ?? null;
  const missingTerm = options.isSuccess && (options.data?.terms.length ?? 0) === 0;

  function openWithDefaults(next: boolean) {
    setOpen(next);
    if (!next) return;
    form.reset({
      term: currentTerm?.id ?? options.data?.terms[0]?.id ?? "",
      name: "",
      notes: "",
    });
  }

  const onSubmit = form.handleSubmit(async (values) => {
    const payload: TimetableInput = {
      term: values.term,
      name: values.name,
      notes: values.notes,
    };
    try {
      const created = await create.mutateAsync(payload);
      toast.success("Draft timetable created.");
      setOpen(false);
      router.push(`/admin/timetables/${created.id}`);
    } catch (error) {
      applyServerErrors(form, error, CREATE_KEYS, "The timetable could not be created.");
    }
  });

  if (missingTerm) {
    return (
      <div className="flex flex-wrap items-center gap-2">
        <span title="Add a term in Timetable configuration first." className="inline-flex">
          <Button disabled aria-disabled>
            <CalendarDays className="size-4" aria-hidden />
            New timetable
          </Button>
        </span>
        <Button asChild variant="outline">
          <Link href="/admin/timetables/settings">
            <Plus className="size-4" aria-hidden />
            Add a term
          </Link>
        </Button>
      </div>
    );
  }

  return (
    <Dialog open={open} onOpenChange={openWithDefaults}>
      <DialogTrigger asChild>
        <Button>
          <CalendarDays className="size-4" aria-hidden />
          New timetable
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>New timetable</DialogTitle>
          <DialogDescription>
            Each term can carry several versions. New timetables start as a draft and only reach
            students and tutors after you publish them. A draft started for a term that already has
            a live timetable supersedes it when published.
          </DialogDescription>
        </DialogHeader>
        <TimetableFormBody
          form={form}
          onSubmit={onSubmit}
          pending={create.isPending}
          onCancel={() => setOpen(false)}
          terms={(options.data?.terms ?? []).map((term) => ({
            value: term.id,
            label: `${term.name}${term.is_current ? " (current)" : ""} · ${formatDate(term.start_date)} – ${formatDate(term.end_date)}`,
          }))}
        />
      </DialogContent>
    </Dialog>
  );
}

/** Renames a timetable and edits its notes. */
export function TimetableDetailsDialog({ timetable }: { timetable: TimetableDetail }) {
  const [open, setOpen] = React.useState(false);
  const update = useUpdateTimetable();
  const form = useForm<TimetableDetailsValues>({
    resolver: zodResolver(timetableDetailsSchema),
    defaultValues: { name: timetable.name, notes: timetable.notes },
  });

  function handleOpenChange(next: boolean) {
    if (next) form.reset({ name: timetable.name, notes: timetable.notes });
    setOpen(next);
  }

  const onSubmit = form.handleSubmit(async (values) => {
    const payload: TimetableDetailsInput = { name: values.name, notes: values.notes };
    try {
      await update.mutateAsync({ id: timetable.id, data: payload });
      toast.success("Timetable details saved.");
      setOpen(false);
    } catch (error) {
      applyServerErrors(form, error, DETAIL_KEYS, "The details could not be saved.");
    }
  });

  const writable = timetable.status === "draft";

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          disabled={!writable}
          title={writable ? undefined : "Publish a new draft to rename this version."}
        >
          <PencilLine className="size-4" aria-hidden />
          Edit details
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Edit timetable details</DialogTitle>
          <DialogDescription>
            The label appears wherever this version is listed. Only drafts can be edited.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={onSubmit} className="space-y-4" noValidate>
          <FormError message={form.formState.errors.root?.message} title="Could not save" />
          <FormField
            id="timetable-details-name"
            label="Label"
            description="Leave blank to use the term name."
            error={form.formState.errors.name?.message}
            {...form.register("name")}
          />
          <div className="space-y-1">
            <Label htmlFor="timetable-details-notes">Notes</Label>
            <Textarea id="timetable-details-notes" rows={4} {...form.register("notes")} />
            {form.formState.errors.notes ? (
              <p className="text-sm text-destructive">{form.formState.errors.notes.message}</p>
            ) : null}
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <SubmitButton pending={update.isPending}>Save changes</SubmitButton>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

