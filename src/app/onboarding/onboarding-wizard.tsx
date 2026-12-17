"use client";

import { ArrowRight, Check, GraduationCap, Loader2, Sparkles } from "lucide-react";
import { useRouter } from "next/navigation";
import * as React from "react";
import { toast } from "sonner";

import { Brand } from "@/components/brand";
import { ErrorBlock, LoadingBlock } from "@/components/console/query-state";
import { FormError } from "@/components/forms/form-error";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { describeError } from "@/lib/api/client";
import { useCompleteOnboarding } from "@/lib/query/accounts";
import { useLevels } from "@/lib/query/academics";
import { cn } from "@/lib/utils";

type OnboardingWizardProps = {
  firstName: string;
  initialLevel: string;
  homeHref: string;
};

/**
 * First-run setup, one question.
 *
 * Subjects are sold per cart on the subscription page, so asking for them here —
 * twice, with a price quote — made signup longer than the decision it collects.
 * This step stores the level and flips the onboarded flag, then hands over to the
 * console; the student picks subjects when they subscribe or from their profile.
 */
export function OnboardingWizard({ firstName, initialLevel, homeHref }: OnboardingWizardProps) {
  const router = useRouter();
  const levels = useLevels();
  const complete = useCompleteOnboarding();

  const [level, setLevel] = React.useState(initialLevel);
  const [formError, setFormError] = React.useState<string | null>(null);

  const levelOptions = levels.data ?? [];

  const finish = () => {
    setFormError(null);

    complete.mutate(
      { academic_level: level },
      {
        onSuccess: () => {
          toast.success("You're all set. Happy revising!");
          router.replace(homeHref);
          router.refresh();
        },
        onError: (error) => {
          const message = describeError(error, "Your setup could not be saved.");
          setFormError(message);
          toast.error(message);
        },
      },
    );
  };

  return (
    <div className="relative flex min-h-svh flex-col overflow-hidden bg-sr-tint">
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <div className="absolute -top-40 left-1/2 size-[36rem] -translate-x-1/2 rounded-full bg-primary/10 blur-3xl" />
        <div className="absolute -right-24 top-32 size-72 rounded-full bg-brand-gold/20 blur-3xl" />
      </div>

      <header className="relative flex items-center justify-between px-4 py-4 sm:px-6">
        <Brand href="/onboarding" />
        <ThemeToggle />
      </header>

      <main className="relative flex flex-1 items-start justify-center px-4 pb-12 sm:px-6">
        <div className="w-full max-w-2xl space-y-6">
          <div className="flex items-start gap-4 rounded-2xl border border-border bg-card/80 p-5 shadow-sm backdrop-blur">
            <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-brand-gold/20 text-brand-ink ring-1 ring-brand-gold/40">
              <Sparkles className="size-6" aria-hidden />
            </span>
            <div className="min-w-0 space-y-1">
              <h1 className="font-heading text-xl font-semibold tracking-tight text-balance sm:text-2xl">
                Welcome{firstName ? `, ${firstName}` : ""}
              </h1>
              <p className="text-sm text-muted-foreground">
                One quick question and your revision library is ready.
              </p>
            </div>
          </div>

          <Card className="shadow-sm ring-1 ring-foreground/5">
            <CardHeader>
              <CardTitle>Which level are you revising for?</CardTitle>
              <CardDescription>
                Your level decides which past papers and notes we surface first.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {levels.isPending ? <LoadingBlock rows={3} label="Loading levels" /> : null}

              {levels.isError ? (
                <ErrorBlock
                  message="Levels could not be loaded."
                  onRetry={() => levels.refetch()}
                />
              ) : null}

              {!levels.isPending && !levels.isError && levelOptions.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No class levels have been set up yet — please contact your administrator.
                </p>
              ) : null}

              {levelOptions.length > 0 ? (
                <fieldset>
                  <legend className="sr-only">Academic level</legend>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {levelOptions.map((option) => {
                      const active = level === option.slug;

                      return (
                        <button
                          key={option.id}
                          type="button"
                          aria-pressed={active}
                          onClick={() => setLevel(option.slug)}
                          className={cn(
                            "flex cursor-pointer items-center gap-3 rounded-xl border p-4 text-left transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                            active
                              ? "border-primary bg-primary/5 shadow-sm"
                              : "border-border bg-background hover:bg-muted/60",
                          )}
                        >
                          <span
                            className={cn(
                              "flex size-10 shrink-0 items-center justify-center rounded-xl",
                              active
                                ? "bg-primary/10 text-primary"
                                : "bg-muted text-muted-foreground",
                            )}
                          >
                            <GraduationCap className="size-5" aria-hidden />
                          </span>
                          <span className="min-w-0 flex-1 text-sm font-medium">
                            {option.name}
                          </span>
                          <span
                            aria-hidden
                            className={cn(
                              "flex size-5 shrink-0 items-center justify-center rounded-full border",
                              active ? "border-primary bg-primary" : "border-border",
                            )}
                          >
                            {active ? (
                              <Check className="size-3 text-primary-foreground" />
                            ) : null}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </fieldset>
              ) : null}

              <FormError title="Setup not saved" message={formError} />
            </CardContent>
            <CardFooter className="flex-col-reverse items-stretch gap-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs text-muted-foreground">
                You can change your level under My studies. Subjects are picked when you
                subscribe.
              </p>
              <Button
                type="button"
                className="w-full sm:w-auto"
                onClick={finish}
                disabled={!level || complete.isPending}
              >
                {complete.isPending ? (
                  <Loader2 className="size-4 animate-spin" aria-hidden />
                ) : null}
                Start revising
                <ArrowRight className="size-4" aria-hidden />
              </Button>
            </CardFooter>
          </Card>
        </div>
      </main>
    </div>
  );
}
