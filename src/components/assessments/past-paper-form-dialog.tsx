"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { FilePlus2 } from "lucide-react";
import * as React from "react";
import { useForm, useWatch } from "react-hook-form";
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
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { describeError } from "@/lib/api/client";
import { useSubjectOptions } from "@/lib/query/academics";
import { useCreatePastPaper } from "@/lib/query/assessments";
import { pastPaperSchema, type PastPaperValues } from "@/lib/validation/assessments";

function defaultsForPaper(): PastPaperValues {
  return {
    subject: "",
    topic: "",
    exam_title: "",
    year: new Date().getFullYear() - 1,
    paper_label: "",
    description: "",
    instructions: "",
  };
}

export function PastPaperFormDialog() {
  const [open, setOpen] = React.useState(false);
  const subjects = useSubjectOptions();
  const create = useCreatePastPaper();
  const form = useForm<PastPaperValues>({
    resolver: zodResolver(pastPaperSchema),
    defaultValues: defaultsForPaper(),
  });

  const subjectId = useWatch({ control: form.control, name: "subject" });
  const topicId = useWatch({ control: form.control, name: "topic" });
  const selectedSubject = subjects.data?.find((item) => item.id === subjectId);

  const onSubmit = form.handleSubmit(async (values) => {
    try {
      await create.mutateAsync({
        subject: values.subject,
        topic: values.topic === "" ? null : values.topic,
        exam_title: values.exam_title,
        year: values.year,
        paper_label: values.paper_label,
        description: values.description,
        instructions: values.instructions,
      });
      toast.success("Past paper created. Upload the document next.");
      setOpen(false);
      form.reset(defaultsForPaper());
    } catch (error) {
      form.setError("root", {
        message: describeError(error, "The past paper could not be created."),
      });
    }
  });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <FilePlus2 className="size-4" aria-hidden />
          New past paper
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Add a past paper</DialogTitle>
          <DialogDescription>
            Register the paper, upload the document, then publish it to students.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={onSubmit} className="space-y-4">
          {form.formState.errors.root ? (
            <FormError message={form.formState.errors.root.message ?? ""} />
          ) : null}

          <FormField
            id="paper-title"
            label="Examination"
            placeholder="e.g. Uganda Certificate of Education"
            error={form.formState.errors.exam_title?.message}
            {...form.register("exam_title")}
          />

          <div className="grid gap-4 sm:grid-cols-2">
            <SelectField
              id="paper-subject"
              label="Subject"
              value={subjectId}
              onValueChange={(value) => {
                form.setValue("subject", value, { shouldValidate: true });
                form.setValue("topic", "");
              }}
              options={(subjects.data ?? []).map((item) => ({ value: item.id, label: item.name }))}
              placeholder="Choose a subject"
              error={form.formState.errors.subject?.message}
            />
            <SelectField
              id="paper-topic"
              label="Topic"
              value={topicId}
              onValueChange={(value) => form.setValue("topic", value)}
              options={[
                { value: "", label: "No specific topic" },
                ...(selectedSubject?.topics ?? []).map((topic) => ({
                  value: topic.id,
                  label: topic.title,
                })),
              ]}
              error={form.formState.errors.topic?.message}
            />
            <FormField
              id="paper-year"
              type="number"
              min={1990}
              max={2100}
              label="Year"
              error={form.formState.errors.year?.message}
              {...form.register("year", { valueAsNumber: true })}
            />
            <FormField
              id="paper-label"
              label="Paper"
              placeholder="e.g. Paper 1"
              error={form.formState.errors.paper_label?.message}
              {...form.register("paper_label")}
            />
          </div>

          <FormField
            id="paper-description"
            label="Description"
            placeholder="What does this paper cover?"
            error={form.formState.errors.description?.message}
            {...form.register("description")}
          />

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
              disabled={create.isPending}
            >
              Cancel
            </Button>
            <SubmitButton pending={create.isPending}>Create paper</SubmitButton>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
