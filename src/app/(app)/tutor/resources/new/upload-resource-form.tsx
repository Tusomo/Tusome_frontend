"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft, FileUp } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import * as React from "react";
import { useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";

import { FileDropzone } from "@/components/console/file-dropzone";
import { PageHeader } from "@/components/console/page-header";
import { EmptyBlock, InlineSpinner } from "@/components/console/query-state";
import { UploadProgressList } from "@/components/console/upload-progress-list";
import { FormError } from "@/components/forms/form-error";
import { FormField } from "@/components/forms/form-field";
import { SelectField } from "@/components/forms/select-field";
import { SubmitButton } from "@/components/forms/submit-button";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Textarea } from "@/components/ui/textarea";
import { useDirectUpload } from "@/hooks/use-direct-upload";
import { describeError, toFieldErrors } from "@/lib/api/client";
import { useAssignments, useLevels, useSubjectOptions } from "@/lib/query/academics";
import { useCreateResource, type ResourceCreatePayload } from "@/lib/query/resources";
import { useUploadConfig } from "@/lib/query/uploads";
import { RESOURCE_UPLOAD_HINT } from "@/lib/uploads";
import { DirectUploadUnavailableError } from "@/lib/uploads/upload-types";
import {
  RESOURCE_TYPES,
  uploadResourceSchema,
  type UploadResourceValues,
} from "@/lib/validation/console";

export function UploadResourceForm() {
  const router = useRouter();
  const assignments = useAssignments();
  const options = useSubjectOptions();
  const levels = useLevels();
  const create = useCreateResource();
  const uploadConfig = useUploadConfig();
  const uploads = useDirectUpload({ purpose: "resource" });

  const [files, setFiles] = React.useState<File[]>([]);
  const [submitNow, setSubmitNow] = React.useState(false);

  // `direct` means the browser PUTs straight into R2 and sends upload ids;
  // anything else (local development, R2 unset) streams through the API.
  const directEnabled = uploadConfig.data?.mode === "direct";
  const busy = create.isPending || uploads.isUploading;

  const form = useForm<UploadResourceValues>({
    resolver: zodResolver(uploadResourceSchema),
    defaultValues: {
      subject: "",
      topic: "",
      level: "",
      title: "",
      description: "",
      content_type: "notes",
      external_url: "",
    },
  });

  const subjectId = useWatch({ control: form.control, name: "subject" });
  const contentType = useWatch({ control: form.control, name: "content_type" });
  const topicId = useWatch({ control: form.control, name: "topic" });
  const levelId = useWatch({ control: form.control, name: "level" });

  const allowedSubjects = React.useMemo(() => {
    const assigned = new Set((assignments.data ?? []).map((row) => row.subject.id));
    return (options.data ?? []).filter((subject) => assigned.has(subject.id));
  }, [assignments.data, options.data]);

  const topics = allowedSubjects.find((subject) => subject.id === subjectId)?.topics ?? [];

  const onSubmit = form.handleSubmit(async (values) => {
    if (files.length === 0 && !values.external_url) {
      form.setError("root", {
        message: "Attach at least one file or provide a link to an external resource.",
      });
      return;
    }

    const fields = {
      subject: values.subject,
      topic: values.topic,
      level: values.level,
      title: values.title,
      description: values.description,
      content_type: values.content_type,
      external_url: values.external_url,
    };

    // Fallback path: the API was configured for direct uploads a moment ago but
    // no longer is (deploy or credential rotation). Stream the files through the
    // endpoint instead of asking the tutor to retry.
    const buildMultipart = () => {
      const body = new FormData();
      Object.entries(fields).forEach(([key, value]) => {
        if (value) body.set(key, value);
      });
      body.set("submit", submitNow ? "true" : "false");
      files.forEach((file) => body.append("files", file));
      return body;
    };

    try {
      let payload: FormData | ResourceCreatePayload;

      if (directEnabled && files.length > 0) {
        uploads.reset();
        const completed = await uploads.run(files);
        payload = {
          ...fields,
          submit: submitNow,
          upload_ids: completed.map((result) => result.uploadId),
        };
      } else {
        payload = buildMultipart();
      }

      const resource = await create.mutateAsync(payload);
      toast.success(
        submitNow ? "Resource uploaded and submitted for review." : "Draft saved.",
      );
      router.push(`/tutor/resources/${resource.id}`);
    } catch (error) {
      if (error instanceof DirectUploadUnavailableError) {
        try {
          const resource = await create.mutateAsync(buildMultipart());
          toast.success(
            submitNow ? "Resource uploaded and submitted for review." : "Draft saved.",
          );
          router.push(`/tutor/resources/${resource.id}`);
        } catch (fallbackError) {
          const message = describeError(fallbackError, "The upload failed. Please try again.");
          form.setError("root", { message });
          toast.error(message);
        }
        return;
      }
      const fieldErrors = toFieldErrors(error);
      if (fieldErrors.title) form.setError("title", { message: fieldErrors.title });
      if (fieldErrors.external_url)
        form.setError("external_url", { message: fieldErrors.external_url });
      if (fieldErrors.subject) form.setError("subject", { message: fieldErrors.subject });
      if (fieldErrors.topic) form.setError("topic", { message: fieldErrors.topic });
      if (fieldErrors.level) form.setError("level", { message: fieldErrors.level });
      if (fieldErrors.upload_ids)
        form.setError("root", { message: fieldErrors.upload_ids });

      // The banner renders above the fold on a long form, so a failed submit also
      // raises a toast; "nothing happened" reports are usually a missed banner.
      const hasFieldErrors = Object.keys(fieldErrors).length > 0;
      const message = hasFieldErrors
        ? (Object.values(fieldErrors)[0] ?? "Please fix the highlighted fields and try again.")
        : describeError(error, "The upload failed. Please try again.");
      if (!hasFieldErrors) form.setError("root", { message });
      toast.error(message);
    }
  });

  if (assignments.isPending || options.isPending || levels.isPending) {
    return (
      <div className="space-y-4">
        <PageHeader eyebrow="Tutor" title="Upload a resource" />
        <InlineSpinner label="Loading your subjects" />
      </div>
    );
  }

  if (allowedSubjects.length === 0) {
    return (
      <div className="space-y-4">
        <PageHeader eyebrow="Tutor" title="Upload a resource" />
        <EmptyBlock
          icon={FileUp}
          title="No subjects assigned"
          description="An administrator must approve your tutor account and assign at least one subject before you can upload."
          action={
            <Button asChild variant="outline">
              <Link href="/tutor">Back to dashboard</Link>
            </Button>
          }
        />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <PageHeader
        eyebrow="Tutor"
        title="Upload a resource"
        description="Files are stored privately; students only ever see approved resources."
        actions={
          <Button asChild variant="outline">
            <Link href="/tutor/resources">
              <ArrowLeft className="size-4" aria-hidden />
              My resources
            </Link>
          </Button>
        }
      />

      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        <FormError message={form.formState.errors.root?.message} title="Upload failed" />

        <Card>
          <CardHeader>
            <CardTitle>Resource details</CardTitle>
            <CardDescription>Everything here is shown to students once published.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <SelectField
                id="upload-subject"
                label="Subject"
                value={subjectId}
                placeholder="Choose a subject"
                options={allowedSubjects.map((subject) => ({
                  value: subject.id,
                  label: `${subject.name} (${subject.code})`,
                }))}
                error={form.formState.errors.subject?.message}
                onValueChange={(value) => {
                  form.setValue("subject", value, { shouldValidate: true });
                  form.setValue("topic", "");
                }}
              />

              {topics.length > 0 ? (
                <SelectField
                  id="upload-topic"
                  label="Topic"
                  value={topicId}
                  placeholder="Choose a topic"
                  options={topics.map((topic) => ({ value: topic.id, label: topic.title }))}
                  error={form.formState.errors.topic?.message}
                  onValueChange={(value) =>
                    form.setValue("topic", value, { shouldValidate: true })
                  }
                />
              ) : (
                <div className="flex items-end">
                  <p className="text-sm text-muted-foreground">
                    This subject has no topics yet — ask an administrator to add one.
                  </p>
                </div>
              )}
            </div>

            <FormField
              id="upload-title"
              label="Title"
              placeholder="e.g. Quadratic equations — worked examples"
              error={form.formState.errors.title?.message}
              {...form.register("title")}
            />

            <div className="space-y-1">
              <label htmlFor="upload-description" className="text-sm font-medium">
                Description
              </label>
              <Textarea
                id="upload-description"
                rows={4}
                placeholder="What does this resource cover, and how should students use it?"
                {...form.register("description")}
              />
              {form.formState.errors.description ? (
                <p className="text-sm text-destructive">
                  {form.formState.errors.description.message}
                </p>
              ) : null}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <SelectField
                id="upload-level"
                label="Class level"
                value={levelId}
                placeholder="Choose a class level"
                options={(levels.data ?? []).map((level) => ({
                  value: level.id,
                  label: level.name,
                }))}
                description="Students see the resource under this class."
                error={form.formState.errors.level?.message}
                onValueChange={(value) =>
                  form.setValue("level", value, { shouldValidate: true })
                }
              />

              <SelectField
                id="upload-content-type"
                label="Resource type"
                value={contentType}
                options={[...RESOURCE_TYPES]}
                error={form.formState.errors.content_type?.message}
                onValueChange={(value) =>
                  form.setValue("content_type", value as UploadResourceValues["content_type"])
                }
              />
            </div>

            <FormField
              id="upload-external-url"
              label="External link (optional)"
              placeholder="https://"
              description="Use this for resources hosted elsewhere, such as a video platform."
              error={form.formState.errors.external_url?.message}
              {...form.register("external_url")}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Files</CardTitle>
            <CardDescription>
              {RESOURCE_UPLOAD_HINT} The first file becomes the primary download.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <FileDropzone files={files} onFilesChange={setFiles} disabled={busy} />

            <UploadProgressList items={uploads.items} onCancel={uploads.cancel} />

            <label className="flex items-start gap-3 rounded-md border border-border p-3 text-sm">
              <Checkbox
                checked={submitNow}
                onCheckedChange={(checked) => setSubmitNow(checked === true)}
                aria-describedby="submit-now-hint"
                disabled={busy}
              />
              <span>
                <span className="block font-medium">Submit for review now</span>
                <span id="submit-now-hint" className="block text-muted-foreground">
                  Leave unchecked to keep working on it as a private draft.
                </span>
              </span>
            </label>
          </CardContent>
        </Card>

        <div className="flex flex-wrap items-center gap-2">
          <SubmitButton pending={busy}>
            {uploads.isUploading
              ? "Uploading…"
              : submitNow
                ? "Upload and submit"
                : "Save draft"}
          </SubmitButton>
          <Button asChild type="button" variant="ghost" disabled={busy}>
            <Link href="/tutor/resources">Cancel</Link>
          </Button>
        </div>
      </form>
    </div>
  );
}

