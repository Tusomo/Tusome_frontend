"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { MessageSquare } from "lucide-react";
import * as React from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { EmptyBlock, ErrorBlock, LoadingBlock } from "@/components/console/query-state";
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
import { formatDateTime } from "@/lib/format";
import { useClassComments, useSaveClassComment } from "@/lib/query/classes";
import { classCommentSchema, type ClassCommentValues } from "@/lib/validation/classes";

/**
 * The student's own feedback on one class.
 *
 * A student writes a single note once the session has finished and may rewrite it
 * later. The note is private to the programme team: no classmate and not the tutor
 * who taught the session reads it. The author sees only their own row here, and
 * administrators moderate the whole queue under Admin → Comments.
 */
export function ClassCommentsDialog({
  classItem,
  triggerLabel = "Feedback",
}: {
  classItem: Pick<ClassSummary, "id" | "title">;
  /** The wording of the trigger; the feedback page asks for a note directly. */
  triggerLabel?: string;
}) {
  const [open, setOpen] = React.useState(false);
  const comments = useClassComments(classItem.id, open);
  const save = useSaveClassComment();

  const canComment = Boolean(comments.data?.can_comment);
  const mine = comments.data?.mine ?? null;

  const form = useForm<ClassCommentValues>({
    resolver: zodResolver(classCommentSchema),
    defaultValues: { body: "" },
  });
  const seeded = React.useRef<string | null>(null);

  React.useEffect(() => {
    // Seed the editor once per class so a refetch never wipes what is typed.
    if (!comments.data || seeded.current === classItem.id) return;
    seeded.current = classItem.id;
    form.reset({ body: comments.data.mine?.body ?? "" });
  }, [comments.data, classItem.id, form]);

  const onSubmit = form.handleSubmit(async (values) => {
    try {
      await save.mutateAsync({ id: classItem.id, body: values.body });
      toast.success("Thanks — your comment was saved.");
    } catch (error) {
      const fields = toFieldErrors(error);
      if (fields.body) {
        form.setError("body", { message: fields.body });
      } else {
        form.setError("root", {
          message: describeError(error, "Your comment could not be saved."),
        });
      }
    }
  });

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next && save.isPending) return;
        setOpen(next);
      }}
    >
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          <MessageSquare className="size-4" aria-hidden />
          {triggerLabel}
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{classItem.title}</DialogTitle>
          <DialogDescription>
            Your note goes to the programme team only — not your classmates, and not the tutor who
            taught the class. It opens once the session has finished.
          </DialogDescription>
        </DialogHeader>

        {comments.isPending ? <LoadingBlock rows={2} label="Loading comments" /> : null}
        {comments.isError ? (
          <ErrorBlock
            message="We could not load your feedback for this class."
            onRetry={() => void comments.refetch()}
          />
        ) : null}

        {comments.data && comments.data.results.length === 0 ? (
          <EmptyBlock
            icon={MessageSquare}
            title="You have not commented yet"
            description={
              canComment
                ? "Tell the programme team what worked and what could be clearer next time."
                : "Feedback opens once this class has finished."
            }
          />
        ) : null}

        {comments.data && comments.data.results.length > 0 ? (
          <ul className="divide-y divide-border rounded-lg border border-border">
            {comments.data.results.map((comment) => (
              <li key={comment.id} className="space-y-1 p-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-medium">Your note</span>
                  <span className="text-xs text-muted-foreground">
                    {formatDateTime(comment.updated_at)}
                  </span>
                </div>
                <p className="whitespace-pre-line text-sm text-muted-foreground">{comment.body}</p>
                {comment.status === "hidden" ? (
                  <p className="text-xs text-muted-foreground">
                    A moderator hid this note after a review. Saving an edit brings it back.
                  </p>
                ) : null}
              </li>
            ))}
          </ul>
        ) : null}

        {canComment ? (
          <form
            onSubmit={onSubmit}
            className="space-y-2 rounded-lg border border-border p-3"
            noValidate
          >
            <FormError message={form.formState.errors.root?.message} title="Could not save" />
            <Label htmlFor={`class-comment-${classItem.id}`}>
              {mine ? "Update your comment" : "Leave a comment"}
            </Label>
            <Textarea
              id={`class-comment-${classItem.id}`}
              rows={3}
              maxLength={1000}
              placeholder="What was useful? What could be clearer next time?"
              disabled={save.isPending}
              aria-invalid={Boolean(form.formState.errors.body)}
              aria-describedby={
                form.formState.errors.body ? `class-comment-${classItem.id}-error` : undefined
              }
              {...form.register("body")}
            />
            {form.formState.errors.body ? (
              <p id={`class-comment-${classItem.id}-error`} className="text-sm text-destructive">
                {form.formState.errors.body.message}
              </p>
            ) : null}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs text-muted-foreground">
                {mine
                  ? "Saving replaces your previous note and clears any moderation."
                  : "One comment per class; you can edit it later."}
              </p>
              <SubmitButton pending={save.isPending}>
                {save.isPending ? "Saving…" : mine ? "Update comment" : "Post comment"}
              </SubmitButton>
            </div>
          </form>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
