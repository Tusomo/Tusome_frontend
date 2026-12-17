"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { UserPlus } from "lucide-react";
import * as React from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";

import { FormError } from "@/components/forms/form-error";
import { FormField } from "@/components/forms/form-field";
import { SelectField } from "@/components/forms/select-field";
import { SubmitButton } from "@/components/forms/submit-button";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { FieldError, FieldLabel } from "@/components/ui/field";
import { Switch } from "@/components/ui/switch";
import { describeValidationError, toFieldErrors } from "@/lib/api/client";
import { formatDate } from "@/lib/format";
import { useUsers } from "@/lib/query/accounts";
import {
  useAdminGrantSubscription,
  useBillingCatalog,
  useBillingQuote,
  useStudentOpenSubscription,
} from "@/lib/query/subscriptions";
import {
  adminSubjectGrantSchema,
  type AdminSubjectGrantValues,
} from "@/lib/validation/subscriptions";

import { SubjectCart } from "./subject-cart";
import { SubjectCartSummary } from "./subject-cart-summary";

const SEARCH_DEBOUNCE_MS = 300;
const GRANT_FIELDS = ["student", "subjects", "replace"] as const;

/** Create a subject-priced subscription for a student from the console. */
export function GrantSubjectsDialog() {
  const [open, setOpen] = React.useState(false);
  const [search, setSearch] = React.useState("");
  const [term, setTerm] = React.useState("");
  const [studentLabel, setStudentLabel] = React.useState("");

  React.useEffect(() => {
    const timer = window.setTimeout(() => setTerm(search.trim()), SEARCH_DEBOUNCE_MS);
    return () => window.clearTimeout(timer);
  }, [search]);

  const students = useUsers({
    search: term || undefined,
    role: "student",
    is_active: "true",
    page_size: 20,
    ordering: "first_name",
  });
  const catalog = useBillingCatalog();
  const grant = useAdminGrantSubscription();

  const form = useForm<AdminSubjectGrantValues>({
    resolver: zodResolver(adminSubjectGrantSchema),
    defaultValues: { student: "", subjects: [], replace: false },
  });

  const selectedStudent = useWatch({ control: form.control, name: "student" }) ?? "";
  const replaceOpenSubscription = useWatch({ control: form.control, name: "replace" }) ?? false;
  const selectedSubjects = useWatch({ control: form.control, name: "subjects" }) ?? [];
  const quote = useBillingQuote(selectedSubjects);
  const openSubscription = useStudentOpenSubscription(selectedStudent);
  const existing = openSubscription.data?.results[0] ?? null;

  const studentOptions = React.useMemo(() => {
    const loaded = (students.data?.results ?? []).map((user) => ({
      value: user.id,
      label: user.full_name ? `${user.full_name} — ${user.email}` : user.email,
    }));
    if (selectedStudent && !loaded.some((option) => option.value === selectedStudent)) {
      return [{ value: selectedStudent, label: studentLabel }, ...loaded];
    }
    return loaded;
  }, [students.data, selectedStudent, studentLabel]);

  const totalStudents = students.data?.count ?? 0;
  const studentHint =
    students.isPending
      ? "Loading student accounts…"
      : totalStudents > studentOptions.length
        ? `Showing ${studentOptions.length} of ${totalStudents} matches — keep typing to narrow the list.`
        : undefined;

  function handleOpenChange(next: boolean) {
    setOpen(next);
    if (!next) return;
    form.reset();
    setSearch("");
    setTerm("");
    setStudentLabel("");
  }

  function toggleSubject(subjectId: string) {
    const next = selectedSubjects.includes(subjectId)
      ? selectedSubjects.filter((item) => item !== subjectId)
      : [...selectedSubjects, subjectId];
    form.setValue("subjects", next, { shouldValidate: true, shouldDirty: true });
  }

  const onSubmit = form.handleSubmit(async (values) => {
    if (existing && !values.replace) {
      form.setError("replace", {
        message: "Confirm that the open subscription should be replaced.",
      });
      return;
    }
    try {
      const created = await grant.mutateAsync({
        student: values.student,
        subjects: values.subjects,
        replace: values.replace,
      });
      toast.success(
        existing && values.replace
          ? `${created.display_name} created. The previous subscription was cancelled.`
          : created.status === "active"
            ? `${created.display_name} activated.`
            : `${created.display_name} created. The student pays by mobile money to activate it.`,
      );
      setOpen(false);
      form.reset();
      setStudentLabel("");
    } catch (error) {
      const fields = toFieldErrors(error);
      const known = GRANT_FIELDS.filter((field) => fields[field]);
      known.forEach((field) => form.setError(field, { message: fields[field] }));
      if (known.length === 0) {
        form.setError("root", {
          message: describeValidationError(error, "The subscription could not be created."),
        });
      }
    }
  });

  const needsPayment = Number(quote.data?.total_amount ?? 0) > 0;

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button variant="outline">
          <UserPlus className="size-4" aria-hidden />
          Grant a subscription
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>Grant a subscription</DialogTitle>
          <DialogDescription>
            Choose the student and their subjects. The package total for that cart size is
            charged once for the configured period; a paid cart waits for the student&apos;s
            mobile money payment.
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_18rem] lg:items-start">
          <form onSubmit={onSubmit} className="space-y-4" noValidate>
            <FormError
              message={form.formState.errors.root?.message}
              title="Could not create the subscription"
            />
            {students.isError ? (
              <FormError
                message="We could not load the student accounts. Close the dialog and try again."
                title="Students unavailable"
              />
            ) : null}
            {catalog.isError ? (
              <FormError
                message="We could not load the subjects and packages. Close the dialog and try again."
                title="Billing unavailable"
              />
            ) : null}

            <div className="space-y-3 rounded-lg border border-border p-3">
              <FormField
                id="grant-student-search"
                label="Find a student"
                description="Searches active student accounts by name or email."
                type="search"
                autoComplete="off"
                placeholder="Amina or amina@school.rw"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
              <SelectField
                id="grant-student"
                label="Student"
                value={selectedStudent}
                options={studentOptions}
                placeholder={
                  students.isPending ? "Loading accounts…" : "Search, then pick the student"
                }
                description={studentOptions.length > 0 ? studentHint : undefined}
                error={form.formState.errors.student?.message}
                disabled={students.isPending}
                onValueChange={(value) => {
                  const option = studentOptions.find((item) => item.value === value);
                  setStudentLabel(option?.label ?? "");
                  form.setValue("student", value, { shouldValidate: true, shouldDirty: true });
                  form.setValue("replace", false);
                }}
              />
            </div>

            <SubjectCart
              id="grant-subjects"
              subjects={catalog.data?.subjects ?? []}
              selected={selectedSubjects}
              durationWeeks={catalog.data?.duration_weeks ?? 1}
              packageSizes={(catalog.data?.package_prices ?? [])
                .filter((row) => row.is_active)
                .map((row) => row.subject_count)}
              disabled={catalog.isPending || grant.isPending}
              error={form.formState.errors.subjects?.message}
              onToggle={toggleSubject}
            />

            {existing ? (
              <Alert>
                <AlertTitle>This student already has an open subscription</AlertTitle>
                <AlertDescription className="space-y-3">
                  <p>
                    {studentLabel || "This student"} has {existing.display_name}
                    {existing.status === "pending_payment"
                      ? " (awaiting payment)"
                      : existing.current_period_end
                        ? ` (runs until ${formatDate(existing.current_period_end)})`
                        : ""}
                    . Creating a new cart cancels that subscription immediately.
                  </p>
                  <div className="flex items-start justify-between gap-4">
                    <FieldLabel htmlFor="grant-replace" className="text-sm font-medium">
                      Replace the existing subscription
                    </FieldLabel>
                    <Controller
                      control={form.control}
                      name="replace"
                      render={({ field }) => (
                        <Switch
                          id="grant-replace"
                          checked={field.value}
                          onCheckedChange={field.onChange}
                          onBlur={field.onBlur}
                        />
                      )}
                    />
                  </div>
                  {form.formState.errors.replace ? (
                    <FieldError errors={[{ message: form.formState.errors.replace.message }]} />
                  ) : null}
                </AlertDescription>
              </Alert>
            ) : null}

            {needsPayment && quote.data && !quote.data.gateway_available ? (
              <Alert variant="destructive">
                <AlertTitle>Online payments are unavailable</AlertTitle>
                <AlertDescription>
                  The gateway is switched off, so a paid cart cannot be created right now.
                </AlertDescription>
              </Alert>
            ) : null}

            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <SubmitButton
                pending={grant.isPending}
                disabled={
                  !selectedStudent ||
                  selectedSubjects.length === 0 ||
                  openSubscription.isPending ||
                  (Boolean(existing) && !replaceOpenSubscription) ||
                  (needsPayment && quote.data?.gateway_available === false)
                }
              >
                {existing
                  ? replaceOpenSubscription
                    ? "Replace and create"
                    : "Confirm the replacement"
                  : "Create the subscription"}
              </SubmitButton>
            </div>
          </form>

          <SubjectCartSummary quote={quote.data} loading={quote.isPending} title="Grant summary" />
        </div>
      </DialogContent>
    </Dialog>
  );
}


