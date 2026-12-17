"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { CalendarX } from "lucide-react";
import * as React from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { FormError } from "@/components/forms/form-error";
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
import type { ClassSummary } from "@/lib/api/types";
import { useCancelClass } from "@/lib/query/classes";
import { cancelClassSchema, type CancelClassValues } from "@/lib/validation/classes";

/** Cancelling notifies every enrolled student, so a reason is mandatory. */
export function CancelClassDialog({ classItem }: { classItem: ClassSummary }) {
  const [open, setOpen] = React.useState(false);
  const cancel = useCancelClass();
  const form = useForm<CancelClassValues>({
    resolver: zodResolver(cancelClassSchema),
    defaultValues: { reason: "" },
  });

  const onSubmit = form.handleSubmit(async (values) => {
    try {
      await cancel.mutateAsync({ id: classItem.id, reason: values.reason });
      toast.success("Class cancelled and students notified.");
      setOpen(false);
      form.reset({ reason: "" });
    } catch (error) {
      const fields = toFieldErrors(error);
      if (fields.reason) form.setError("reason", { message: fields.reason });
      form.setError("root", { message: describeError(error, "The class could not be cancelled.") });
    }
  });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="sm" className="text-destructive">
          <CalendarX className="size-4" aria-hidden />
          Cancel
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Cancel {classItem.title}?</DialogTitle>
          <DialogDescription>
            Every enrolled student receives an in-app notification and an email with your reason.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={onSubmit} className="space-y-4" noValidate>
          <FormError message={form.formState.errors.root?.message} title="Could not cancel" />
          <div className="space-y-1">
            <Label htmlFor="cancel-reason">Reason</Label>
            <Textarea
              id="cancel-reason"
              rows={3}
              placeholder="Tutor unwell — rescheduled for Thursday."
              aria-invalid={Boolean(form.formState.errors.reason)}
              {...form.register("reason")}
            />
            {form.formState.errors.reason ? (
              <p className="text-sm text-destructive">{form.formState.errors.reason.message}</p>
            ) : null}
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Keep class
            </Button>
            <SubmitButton pending={cancel.isPending} variant="destructive">
              Cancel class
            </SubmitButton>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
