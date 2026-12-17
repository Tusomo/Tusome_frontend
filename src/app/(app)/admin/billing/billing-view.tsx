"use client";

import { Boxes, CalendarRange, Plus, Save, Wallet, X } from "lucide-react";
import * as React from "react";
import { toast } from "sonner";

import { FormError } from "@/components/forms/form-error";
import { FormField } from "@/components/forms/form-field";
import { PageHeader } from "@/components/console/page-header";
import { ErrorBlock, LoadingBlock } from "@/components/console/query-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { describeError, toFieldErrors } from "@/lib/api/client";
import type { BillingCatalog, BillingConfigurationInput } from "@/lib/api/types";
import { formatMoney } from "@/lib/format";
import { useBillingConfiguration, useUpdateBillingConfiguration } from "@/lib/query/subscriptions";

type FormState = {
  currency: string;
  duration_weeks: string;
  part_payment_enabled: boolean;
  part_payment_percent: string;
  balance_grace_days: string;
  class_limit: string;
  assessment_limit: string;
};

/** One editable package tier, keyed by the number of subjects it covers. */
type PackageDraft = { price: string; active: boolean };

const PACKAGE_SIZES = Array.from({ length: 20 }, (_, index) => index + 1);

function formStateFor(data: BillingCatalog): FormState {
  return {
    currency: data.currency,
    duration_weeks: String(data.duration_weeks),
    part_payment_enabled: data.part_payment_enabled,
    part_payment_percent: String(data.part_payment_percent),
    balance_grace_days: String(data.balance_grace_days),
    class_limit: data.class_limit === null ? "" : String(data.class_limit),
    assessment_limit: data.assessment_limit === null ? "" : String(data.assessment_limit),
  };
}

function packageStateFor(data: BillingCatalog): Record<number, PackageDraft> {
  return Object.fromEntries(
    data.package_prices.map((row) => [
      row.subject_count,
      { price: row.price_amount, active: row.is_active },
    ]),
  );
}

/** Console-wide billing rules and one package total per cart size. */
export function BillingView() {
  const configuration = useBillingConfiguration();
  const update = useUpdateBillingConfiguration();

  // Only the admin's edits live in state; the server values stay the baseline, so
  // a refetch never discards untouched fields and unsaved edits survive.
  const [edits, setEdits] = React.useState<Partial<FormState>>({});
  const [packageEdits, setPackageEdits] = React.useState<Record<number, PackageDraft>>({});
  const [addedPackages, setAddedPackages] = React.useState<number[]>([]);
  const [newPackageCount, setNewPackageCount] = React.useState("");
  const [fieldErrors, setFieldErrors] = React.useState<Record<string, string>>({});
  const [formError, setFormError] = React.useState<string | null>(null);

  const baseForm = configuration.data ? formStateFor(configuration.data) : null;
  const form: FormState | null = baseForm ? { ...baseForm, ...edits } : null;
  const packages = {
    ...(configuration.data ? packageStateFor(configuration.data) : {}),
    ...packageEdits,
  };
  const packageRows = Array.from(
    new Set([
      ...(configuration.data?.package_prices.map((row) => row.subject_count) ?? []),
      ...addedPackages,
    ]),
  ).sort((left, right) => left - right);
  const availablePackageSizes = PACKAGE_SIZES.filter((size) => !packageRows.includes(size));
  const activePackages = packageRows.filter((count) => {
    const draft = packages[count];
    return Boolean(draft?.price.trim()) && draft.active;
  }).length;

  if (configuration.isError) {
    return (
      <div className="space-y-6">
        <PageHeader eyebrow="Finance" title="Billing & packages" />
        <ErrorBlock
          message="We could not load the billing configuration."
          onRetry={() => void configuration.refetch()}
        />
      </div>
    );
  }

  if (configuration.isPending || !form || !configuration.data) {
    return (
      <div className="space-y-6">
        <PageHeader
          eyebrow="Finance"
          title="Billing & packages"
          description="Set how long a subscription lasts and the total for each cart size."
        />
        <LoadingBlock rows={4} label="Loading billing configuration" />
      </div>
    );
  }

  const data = configuration.data;
  const durationWeeks = Number.parseInt(form.duration_weeks, 10) || data.duration_weeks;

  function setField<K extends keyof FormState>(key: K, value: FormState[K]) {
    setEdits((current) => ({ ...current, [key]: value }));
  }

  function addPackage() {
    const count = Number.parseInt(newPackageCount, 10);
    if (!count || packageRows.includes(count)) return;
    setAddedPackages((current) => [...current, count].sort((left, right) => left - right));
    setPackageEdits((current) => ({ ...current, [count]: { price: "", active: true } }));
    setNewPackageCount("");
  }

  function removePackage(count: number) {
    setAddedPackages((current) => current.filter((item) => item !== count));
    setPackageEdits((current) => {
      const next = { ...current };
      delete next[count];
      return next;
    });
  }

  function setPackagePrice(count: number, price: string) {
    setPackageEdits((current) => ({
      ...current,
      [count]: { price, active: packages[count]?.active ?? true },
    }));
  }

  function setPackageActive(count: number, isActive: boolean) {
    setPackageEdits((current) => ({
      ...current,
      [count]: { price: packages[count]?.price ?? "", active: isActive },
    }));
  }

  async function handleSave() {
    if (!form) return;
    setFieldErrors({});
    setFormError(null);
    const missingPackagePrice = packageRows.some(
      (count) => !(packages[count]?.price ?? "").trim(),
    );
    if (missingPackagePrice) {
      setFieldErrors({
        package_prices: "Enter a price for every package tier, or switch off one you no longer use.",
      });
      return;
    }
    const payload: BillingConfigurationInput = {
      currency: form.currency.trim().toUpperCase(),
      duration_weeks: Number.parseInt(form.duration_weeks, 10),
      part_payment_enabled: form.part_payment_enabled,
      part_payment_percent: Number.parseInt(form.part_payment_percent, 10),
      balance_grace_days: Number.parseInt(form.balance_grace_days || "0", 10),
      class_limit: form.class_limit.trim() === "" ? null : Number.parseInt(form.class_limit, 10),
      assessment_limit:
        form.assessment_limit.trim() === ""
          ? null
          : Number.parseInt(form.assessment_limit, 10),
      package_prices: packageRows
        .map((count) => ({
          subject_count: count,
          price_amount: (packages[count]?.price ?? "").trim(),
          is_active: packages[count]?.active ?? true,
        }))
        .filter((row) => row.price_amount !== ""),
    };
    try {
      await update.mutateAsync(payload);
      setEdits({});
      setPackageEdits({});
      setAddedPackages([]);
      setNewPackageCount("");
      toast.success("Billing configuration saved.");
    } catch (error) {
      const fields = toFieldErrors(error);
      setFieldErrors(fields);
      if (Object.keys(fields).length === 0) {
        setFormError(describeError(error, "The billing configuration could not be saved."));
      }
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Finance"
        title="Billing & packages"
        description="One purchase covers the configured number of weeks. A package is a single flat total for a cart of exactly that many subjects; a cart without a matching active tier cannot be quoted."
        actions={
          <Button onClick={() => void handleSave()} disabled={update.isPending}>
            <Save className="size-4" aria-hidden />
            {update.isPending ? "Saving…" : "Save changes"}
          </Button>
        }
      />

      <div className="flex flex-wrap gap-2">
        <Badge variant="outline">
          <CalendarRange className="size-3" aria-hidden /> {durationWeeks} week
          {durationWeeks === 1 ? "" : "s"} per purchase
        </Badge>
        <Badge variant={activePackages > 0 ? "default" : "secondary"}>
          <Boxes className="size-3" aria-hidden /> {activePackages} package tier
          {activePackages === 1 ? "" : "s"}
        </Badge>
        <Badge variant={form.part_payment_enabled ? "default" : "secondary"}>
          <Wallet className="size-3" aria-hidden />
          {form.part_payment_enabled
            ? `Part payment ${form.part_payment_percent}%`
            : "Full payment only"}
        </Badge>
      </div>

      <FormError message={formError ?? undefined} title="Could not save billing" />

      <Card>
        <CardHeader>
          <CardTitle>Subscription rules</CardTitle>
          <CardDescription>
            These rules apply to every new package-priced subscription. Existing
            subscriptions keep the price, currency and duration they were sold with.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            <FormField
              id="billing-currency"
              label="Currency"
              maxLength={3}
              value={form.currency}
              error={fieldErrors.currency}
              onChange={(event) => setField("currency", event.target.value)}
            />
            <FormField
              id="billing-duration"
              label="Duration (weeks)"
              type="number"
              min={1}
              max={104}
              value={form.duration_weeks}
              error={fieldErrors.duration_weeks}
              description="Sets the access period only; the package total is flat."
              onChange={(event) => setField("duration_weeks", event.target.value)}
            />
            <FormField
              id="billing-class-limit"
              label="Live classes per month"
              type="number"
              min={0}
              value={form.class_limit}
              error={fieldErrors.class_limit}
              description="Leave blank for unlimited."
              onChange={(event) => setField("class_limit", event.target.value)}
            />
            <FormField
              id="billing-assessment-limit"
              label="Assessments per month"
              type="number"
              min={0}
              value={form.assessment_limit}
              error={fieldErrors.assessment_limit}
              description="Leave blank for unlimited."
              onChange={(event) => setField("assessment_limit", event.target.value)}
            />
            <FormField
              id="billing-grace"
              label="Balance grace days"
              type="number"
              min={0}
              max={365}
              value={form.balance_grace_days}
              error={fieldErrors.balance_grace_days}
              description="Days after activation before an unpaid balance pauses access."
              onChange={(event) => setField("balance_grace_days", event.target.value)}
            />
          </div>

          <div className="rounded-xl border border-border p-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="space-y-1">
                <FieldLabel htmlFor="billing-part-payment" className="text-sm font-medium">
                  Allow part payment
                </FieldLabel>
                <FieldDescription>
                  Only available when the cart has two or more subjects and the percentage
                  is below 100.
                </FieldDescription>
              </div>
              <Switch
                id="billing-part-payment"
                checked={form.part_payment_enabled}
                onCheckedChange={(checked) => setField("part_payment_enabled", checked)}
              />
            </div>
            <Field className="mt-4 max-w-xs">
              <FieldLabel htmlFor="billing-part-percent">Deposit share (%)</FieldLabel>
              <input
                id="billing-part-percent"
                type="number"
                min={1}
                max={100}
                value={form.part_payment_percent}
                disabled={!form.part_payment_enabled}
                aria-invalid={Boolean(fieldErrors.part_payment_percent)}
                aria-describedby={
                  fieldErrors.part_payment_percent ? "billing-part-percent-error" : undefined
                }
                onChange={(event) => setField("part_payment_percent", event.target.value)}
                className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs transition-colors outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50"
              />
              {fieldErrors.part_payment_percent ? (
                <p id="billing-part-percent-error" className="text-sm text-destructive">
                  {fieldErrors.part_payment_percent}
                </p>
              ) : null}
            </Field>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Boxes className="size-4 text-primary" aria-hidden />
            Package prices
          </CardTitle>
          <CardDescription>
            A package is one flat total for a cart of exactly that many subjects, charged once
            for the full {durationWeeks}-week period. A cart whose size has no active tier
            cannot be quoted.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap items-end gap-2 rounded-xl border border-border p-3">
            <div className="w-full space-y-2 sm:w-56">
              <FieldLabel htmlFor="package-size">Add a package</FieldLabel>
              <Select
                value={newPackageCount}
                onValueChange={setNewPackageCount}
                disabled={availablePackageSizes.length === 0}
              >
                <SelectTrigger id="package-size" aria-label="Number of subjects in the package">
                  <SelectValue placeholder="How many subjects?" />
                </SelectTrigger>
                <SelectContent>
                  {availablePackageSizes.map((size) => (
                    <SelectItem key={size} value={String(size)}>
                      {size} subject{size === 1 ? "" : "s"}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <Button type="button" variant="outline" onClick={addPackage} disabled={!newPackageCount}>
              <Plus className="size-4" aria-hidden />
              Add package
            </Button>
            <FieldDescription className="sm:ml-2 sm:max-w-xs">
              Tiers are stored by size, so adding an existing size edits it instead of duplicating.
            </FieldDescription>
          </div>

          {fieldErrors.package_prices ? (
            <p className="text-sm text-destructive">{fieldErrors.package_prices}</p>
          ) : null}

          {packageRows.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No package prices yet. Students cannot checkout until you add a tier for their
              cart size.
            </p>
          ) : (
            <ul className="divide-y divide-border">
              {packageRows.map((count) => {
                const draft = packages[count] ?? { price: "", active: true };
                const price = draft.price;
                return (
                  <li
                    key={count}
                    className="grid gap-3 py-3 sm:grid-cols-[minmax(0,1fr)_10rem_auto] sm:items-center"
                  >
                    <div className="min-w-0">
                      <p className="font-medium">
                        {count} subject{count === 1 ? "" : "s"}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {count === 1
                          ? "Paid in full; deposits need two or more subjects."
                          : "The whole cart is charged this total."}
                      </p>
                    </div>
                    <div className="space-y-1">
                      <label htmlFor={`package-price-${count}`} className="sr-only">
                        Package price for {count} subjects
                      </label>
                      <input
                        id={`package-price-${count}`}
                        inputMode="decimal"
                        value={price}
                        placeholder="0.00"
                        onChange={(event) => setPackagePrice(count, event.target.value)}
                        className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm tabular-nums shadow-xs transition-colors outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
                      />
                      <p className="text-xs text-muted-foreground">
                        {price.trim() ? formatMoney(price, form.currency) : "Not priced"}
                      </p>
                    </div>
                    <div className="flex flex-col gap-2 sm:items-end">
                      <div className="flex items-center gap-2">
                        <Switch
                          id={`package-active-${count}`}
                          checked={draft.active}
                          onCheckedChange={(checked) => setPackageActive(count, checked)}
                          disabled={!price.trim()}
                          aria-label={`Sell the ${count} subject package`}
                        />
                        <FieldLabel
                          htmlFor={`package-active-${count}`}
                          className="text-sm font-normal"
                        >
                          Available
                        </FieldLabel>
                      </div>
                      {addedPackages.includes(count) ? (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => removePackage(count)}
                        >
                          <X className="size-3" aria-hidden />
                          Remove
                        </Button>
                      ) : null}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </CardContent>
      </Card>

      <div className="flex justify-end">
        <Button onClick={() => void handleSave()} disabled={update.isPending}>
          <Save className="size-4" aria-hidden />
          {update.isPending ? "Saving…" : "Save billing settings"}
        </Button>
      </div>
    </div>
  );
}

