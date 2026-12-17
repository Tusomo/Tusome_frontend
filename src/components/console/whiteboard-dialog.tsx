"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { PenTool } from "lucide-react";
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
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { describeError, toFieldErrors } from "@/lib/api/client";
import type { WhiteboardDetail, WhiteboardSummary } from "@/lib/api/types";
import { useCreateWhiteboard, useUpdateWhiteboard } from "@/lib/query/whiteboards";
import { whiteboardSchema, type WhiteboardValues } from "@/lib/validation/console";

type WhiteboardDialogProps = {
  /** When present the dialog renames an existing board instead of creating one. */
  whiteboard?: WhiteboardSummary;
  trigger?: React.ReactNode;
  onCreated?: (whiteboard: WhiteboardDetail) => void;
};

/** Create-or-rename dialog shared by the gallery and the studio header. */
export function WhiteboardDialog({ whiteboard, trigger, onCreated }: WhiteboardDialogProps) {
  const [open, setOpen] = React.useState(false);
  const create = useCreateWhiteboard();
  const update = useUpdateWhiteboard();

  const form = useForm<WhiteboardValues>({
    resolver: zodResolver(whiteboardSchema),
    defaultValues: {
      title: whiteboard?.title ?? "",
      description: whiteboard?.description ?? "",
    },
  });

  const title = whiteboard?.title;
  const description = whiteboard?.description;

  // Reopening starts from what is currently stored, not from a stale draft.
  React.useEffect(() => {
    if (!open) return;
    form.reset({ title: title ?? "", description: description ?? "" });
    form.clearErrors("root");
  }, [open, title, description, form]);

  const pending = create.isPending || update.isPending;

  const onSubmit = form.handleSubmit(async (values) => {
    try {
      if (whiteboard) {
        await update.mutateAsync({ id: whiteboard.id, payload: values });
        toast.success("Whiteboard details updated.");
      } else {
        const created = await create.mutateAsync(values);
        toast.success("Whiteboard created.");
        form.reset({ title: "", description: "" });
        onCreated?.(created);
      }
      setOpen(false);
    } catch (error) {
      const fields = toFieldErrors(error);
      if (fields.title) form.setError("title", { message: fields.title });
      if (fields.description) form.setError("description", { message: fields.description });
      if (Object.keys(fields).length === 0) {
        form.setError("root", {
          message: describeError(error, "The whiteboard could not be saved."),
        });
      }
    }
  });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger ?? (
          <Button>
            <PenTool className="size-4" aria-hidden />
            New whiteboard
          </Button>
        )}
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{whiteboard ? "Rename whiteboard" : "Start a whiteboard"}</DialogTitle>
          <DialogDescription>
            {whiteboard
              ? "The title and description are shown in your gallery. The drawing is saved separately."
              : "Give the canvas a name now; you can rename it at any time from the gallery."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={onSubmit} className="space-y-4" noValidate>
          <FormError message={form.formState.errors.root?.message} title="Could not save" />
          <FormField
            id="whiteboard-title"
            label="Title"
            placeholder="e.g. Respiration diagram"
            maxLength={200}
            error={form.formState.errors.title?.message}
            {...form.register("title")}
          />
          <div className="space-y-1">
            <label htmlFor="whiteboard-description" className="text-sm font-medium">
              Description
            </label>
            <Textarea
              id="whiteboard-description"
              rows={3}
              placeholder="What does this board cover?"
              {...form.register("description")}
              aria-invalid={Boolean(form.formState.errors.description)}
              aria-describedby={
                form.formState.errors.description ? "whiteboard-description-error" : undefined
              }
            />
            {form.formState.errors.description ? (
              <p id="whiteboard-description-error" className="text-sm text-destructive">
                {form.formState.errors.description.message}
              </p>
            ) : null}
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <SubmitButton pending={pending}>
              {whiteboard ? "Save details" : "Create whiteboard"}
            </SubmitButton>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
