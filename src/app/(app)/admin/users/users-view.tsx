"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Plus, UserRound, UserRoundCheck, UserRoundX } from "lucide-react";
import * as React from "react";
import { useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";

import { ConfirmDialog } from "@/components/console/confirm-dialog";
import { DataTable, type Column } from "@/components/console/data-table";
import { FilterBar } from "@/components/console/filter-bar";
import { FilterChips, FilterSearch, FilterSelect } from "@/components/console/filter-controls";
import { PageHeader } from "@/components/console/page-header";
import { PaginationControls } from "@/components/console/pagination-controls";
import { EmptyBlock, ErrorBlock, LoadingBlock } from "@/components/console/query-state";
import { ActiveBadge, TutorStatusBadge } from "@/components/console/status-badge";
import { FormError } from "@/components/forms/form-error";
import { FormField } from "@/components/forms/form-field";
import { SelectField } from "@/components/forms/select-field";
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
import { describeError, toFieldErrors } from "@/lib/api/client";
import type { AdminUser } from "@/lib/api/types";
import { formatRole } from "@/lib/auth/roles";
import { formatDate } from "@/lib/format";
import { useCreateUser, useSetUserActive, useUsers } from "@/lib/query/accounts";
import { useLevels } from "@/lib/query/academics";
import { createUserSchema, type CreateUserValues } from "@/lib/validation/console";

const ROLE_OPTIONS = [
  { value: "student", label: "Student" },
  { value: "tutor", label: "Tutor" },
  { value: "staff", label: "Staff" },
  { value: "admin", label: "Admin" },
];

const ACTIVE_OPTIONS = [
  { value: "all", label: "All" },
  { value: "true", label: "Active" },
  { value: "false", label: "Deactivated" },
];

function CreateUserDialog() {
  const [open, setOpen] = React.useState(false);
  const create = useCreateUser();
  const levels = useLevels();

  const levelOptions = (levels.data ?? []).map((level) => ({
    value: level.slug,
    label: level.name,
  }));

  const form = useForm<CreateUserValues>({
    resolver: zodResolver(createUserSchema),
    defaultValues: {
      first_name: "",
      last_name: "",
      email: "",
      phone: "",
      role: "student",
      academic_level: levelOptions[0]?.value ?? "",
      qualification: "",
      password: "",
      password_confirm: "",
    },
  });

  const role = useWatch({ control: form.control, name: "role" });
  const academicLevel = useWatch({ control: form.control, name: "academic_level" });

  const onSubmit = form.handleSubmit(async (values) => {
    try {
      await create.mutateAsync({
        email: values.email,
        first_name: values.first_name,
        last_name: values.last_name,
        phone: values.phone,
        roles: [values.role],
        academic_level: values.role === "student" ? values.academic_level : undefined,
        qualification: values.role === "tutor" ? values.qualification : undefined,
        password: values.password,
        password_confirm: values.password_confirm,
      });
      toast.success("Account created.");
      setOpen(false);
      form.reset();
    } catch (error) {
      const fields = toFieldErrors(error);
      (Object.keys(fields) as (keyof CreateUserValues)[]).forEach((field) => {
        if (field in form.getValues()) {
          form.setError(field, { message: fields[field] });
        }
      });
      if (Object.keys(fields).length === 0) {
        form.setError("root", {
          message: describeError(error, "The account could not be created."),
        });
      }
    }
  });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <Plus className="size-4" aria-hidden />
          New account
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Create an account</DialogTitle>
          <DialogDescription>
            Admin-created accounts are trusted immediately; tutors still need approval.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={onSubmit} className="space-y-4" noValidate>
          <FormError message={form.formState.errors.root?.message} title="Could not create" />
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              id="new-first-name"
              label="First name"
              error={form.formState.errors.first_name?.message}
              {...form.register("first_name")}
            />
            <FormField
              id="new-last-name"
              label="Last name"
              error={form.formState.errors.last_name?.message}
              {...form.register("last_name")}
            />
          </div>
          <FormField
            id="new-email"
            label="Email"
            type="email"
            autoComplete="off"
            error={form.formState.errors.email?.message}
            {...form.register("email")}
          />
          <FormField
            id="new-phone"
            label="Phone (optional)"
            error={form.formState.errors.phone?.message}
            {...form.register("phone")}
          />
          <SelectField
            id="new-role"
            label="Role"
            value={role}
            options={ROLE_OPTIONS}
            error={form.formState.errors.role?.message}
            onValueChange={(value) => form.setValue("role", value as CreateUserValues["role"])}
          />
          {role === "student" ? (
            <SelectField
              id="new-level"
              label="Academic level"
              value={academicLevel}
              options={levelOptions}
              placeholder={levelOptions.length === 0 ? "No levels configured" : undefined}
              onValueChange={(value) => form.setValue("academic_level", value)}
            />
          ) : null}
          {role === "tutor" ? (
            <FormField
              id="new-qualification"
              label="Qualification"
              description="Reviewed when you approve the tutor."
              error={form.formState.errors.qualification?.message}
              {...form.register("qualification")}
            />
          ) : null}
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              id="new-password"
              label="Temporary password"
              type="password"
              autoComplete="new-password"
              error={form.formState.errors.password?.message}
              {...form.register("password")}
            />
            <FormField
              id="new-password-confirm"
              label="Confirm password"
              type="password"
              autoComplete="new-password"
              error={form.formState.errors.password_confirm?.message}
              {...form.register("password_confirm")}
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <SubmitButton pending={create.isPending}>Create account</SubmitButton>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}


export function UsersView() {
  const [search, setSearch] = React.useState("");
  const [role, setRole] = React.useState("all");
  const [active, setActive] = React.useState("all");
  const [page, setPage] = React.useState(1);

  const users = useUsers({
    search,
    role: role === "all" ? undefined : role,
    is_active: active === "all" ? undefined : active,
    page,
    page_size: 10,
    ordering: "-date_joined",
  });

  const setActiveMutation = useSetUserActive();

  const toggle = (user: AdminUser) => {
    setActiveMutation.mutate(
      { id: user.id, isActive: !user.is_active },
      {
        onSuccess: (updated) =>
          toast.success(
            updated.is_active
              ? `${updated.full_name || updated.email} can sign in again.`
              : `${updated.full_name || updated.email} is deactivated.`,
          ),
        onError: (error) =>
          toast.error(describeError(error, "The account could not be updated.")),
      },
    );
  };

  const columns: Column<AdminUser>[] = [
    {
      key: "user",
      header: "Account",
      cell: (row) => (
        <div className="min-w-0 space-y-0.5">
          <p className="truncate font-medium">{row.full_name || row.email}</p>
          <p className="truncate text-xs text-muted-foreground">{row.email}</p>
        </div>
      ),
    },
    {
      key: "roles",
      header: "Roles",
      cell: (row) => (
        <span className="flex flex-wrap gap-1">
          {row.roles.length === 0 ? (
            <span className="text-xs text-muted-foreground">None</span>
          ) : (
            row.roles.map((r) => (
              <Badge key={r.slug} variant="secondary">
                {formatRole(r.slug)}
              </Badge>
            ))
          )}
        </span>
      ),
    },
    {
      key: "tutor",
      header: "Tutor status",
      className: "hidden md:table-cell",
      cell: (row) =>
        row.tutor_status ? (
          <TutorStatusBadge status={row.tutor_status} />
        ) : (
          <span className="text-xs text-muted-foreground">—</span>
        ),
    },
    {
      key: "active",
      header: "Access",
      cell: (row) => <ActiveBadge active={row.is_active} />,
    },
    {
      key: "joined",
      header: "Joined",
      className: "hidden lg:table-cell",
      cell: (row) => (
        <span className="text-sm text-muted-foreground">{formatDate(row.date_joined)}</span>
      ),
    },
    {
      key: "actions",
      header: "Actions",
      className: "text-right",
      cell: (row) => (
        <ConfirmDialog
          trigger={
            <Button variant="outline" size="sm" disabled={setActiveMutation.isPending}>
              {row.is_active ? (
                <>
                  <UserRoundX className="size-4" aria-hidden />
                  Deactivate
                </>
              ) : (
                <>
                  <UserRoundCheck className="size-4" aria-hidden />
                  Activate
                </>
              )}
            </Button>
          }
          title={
            row.is_active
              ? `Deactivate ${row.full_name || row.email}?`
              : `Activate ${row.full_name || row.email}?`
          }
          description={
            row.is_active
              ? "The account keeps its data but cannot sign in until you reactivate it."
              : "The account can sign in again with its existing password."
          }
          confirmLabel={row.is_active ? "Deactivate" : "Activate"}
          destructive={row.is_active}
          pending={setActiveMutation.isPending}
          onConfirm={() => toggle(row)}
        />
      ),
    },
  ];

  const rows = users.data?.results ?? [];

  return (
    <div className="space-y-4">
      <PageHeader
        eyebrow="Admin"
        title="Accounts"
        description="Create accounts, assign roles and control who can sign in."
        actions={<CreateUserDialog />}
      />

      <FilterBar>
        <FilterSearch
          id="user-search"
          placeholder="Name or email"
          value={search}
          onChange={(value) => {
            setSearch(value);
            setPage(1);
          }}
          className="sm:mr-auto"
        />
        <FilterSelect
          id="user-role"
          label="Filter by role"
          value={role}
          options={[{ value: "all", label: "All roles" }, ...ROLE_OPTIONS]}
          onValueChange={(value) => {
            setRole(value);
            setPage(1);
          }}
          className="sm:w-40"
        />
        <FilterChips
          label="Filter by access"
          value={active}
          options={ACTIVE_OPTIONS}
          onChange={(value) => {
            setActive(value);
            setPage(1);
          }}
        />
      </FilterBar>

      {users.isPending ? <LoadingBlock rows={5} label="Loading accounts" /> : null}

      {users.isError ? (
        <ErrorBlock message="Accounts could not be loaded." onRetry={() => users.refetch()} />
      ) : null}

      {!users.isPending && !users.isError && rows.length === 0 ? (
        <EmptyBlock
          icon={UserRound}
          title="No accounts match"
          description="Adjust the filters, or create a new account."
        />
      ) : null}

      {rows.length > 0 && users.data ? (
        <>
          <DataTable
            caption="Platform accounts"
            columns={columns}
            rows={rows}
            getRowKey={(row) => row.id}
          />
          <PaginationControls
            page={users.data.page}
            numPages={users.data.num_pages}
            count={users.data.count}
            disabled={users.isFetching}
            onPageChange={setPage}
          />
        </>
      ) : null}
    </div>
  );
}

