"use client";

import { Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import * as React from "react";
import { toast } from "sonner";

import { Brand } from "@/components/brand";
import { ErrorBlock, LoadingBlock } from "@/components/console/query-state";
import { FormError } from "@/components/forms/form-error";
import { BackButton } from "@/components/landing/back-button";
import { Reveal } from "@/components/landing/motion-primitives";
import { describeError } from "@/lib/api/client";
import { useLevels } from "@/lib/query/academics";
import { useCompleteOnboarding } from "@/lib/query/accounts";
import { cn } from "@/lib/utils";

type OnboardingWizardProps = {
  firstName: string;
  initialLevel: string;
  homeHref: string;
};

/**
 * First-run setup, one question — redesigned in the Root Square mint & forest-green palette.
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
    <div className="sr-light-surface relative flex min-h-svh flex-col bg-gradient-to-b from-[#CBEBFB] via-[#EAF6ED] via-35% to-[#EAF6ED] px-4 py-7 text-[#092414] [--foreground:#092414] [--muted-foreground:#264D36] sm:px-6 sm:py-10">
      <header className="mx-auto flex w-full max-w-[720px] items-center justify-between gap-3 pb-6 sm:pb-8">
        <Brand href="/onboarding" className="text-[1.45rem]" />
        <BackButton fallbackHref="/" label="Back" />
      </header>

      <main className="mx-auto flex w-full max-w-[720px] flex-1 items-start">
        <Reveal immediate className="w-full">
          <div className="space-y-6 rounded-[24px] border-[1.5px] border-[#165B33] bg-[#FAFDFB] p-5 shadow-[0_12px_32px_rgba(19,80,45,0.1)] sm:p-8">
            <div className="space-y-2">
              <h1 className="font-display text-[2rem] leading-[1.08] text-[#13502D] uppercase sm:text-[2.35rem]">
                Welcome{firstName ? `, ${firstName}` : ""}! Which level are you revising for?
              </h1>
              <p className="text-sm leading-relaxed text-[#264D36] sm:text-base">
                One quick question and your revision library is ready. Your level decides which
                past papers and notes we surface first.
              </p>
            </div>

            <div className="space-y-3">
              {levels.isPending ? <LoadingBlock rows={3} label="Loading levels" /> : null}

              {levels.isError ? (
                <ErrorBlock
                  message="Levels could not be loaded."
                  onRetry={() => levels.refetch()}
                />
              ) : null}

              {!levels.isPending && !levels.isError && levelOptions.length === 0 ? (
                <p className="text-sm text-[#264D36]">
                  No class levels have been set up yet — please contact your administrator.
                </p>
              ) : null}

              {levelOptions.length > 0 ? (
                <fieldset>
                  <legend className="sr-only">Academic level</legend>
                  <div className="flex flex-col gap-3">
                    {levelOptions.map((option) => {
                      const active = level === option.slug;

                      return (
                        <button
                          key={option.id}
                          type="button"
                          aria-pressed={active}
                          onClick={() => setLevel(option.slug)}
                          className={cn(
                            "flex w-full cursor-pointer items-center justify-between gap-3 rounded-[16px] px-4 py-4 text-left transition-all outline-none active:scale-[0.99] focus-visible:ring-3 focus-visible:ring-[#15B54D]/40",
                            active
                              ? "border-2 border-[#13502D] bg-[#DDF2E3]"
                              : "border border-[#2D7A4D] bg-[#EAF6ED] hover:-translate-y-0.5 hover:bg-[#DDF2E3]",
                          )}
                        >
                          <div className="min-w-0 space-y-0.5">
                            <span className="block text-[15px] font-semibold text-[#13502D]">
                              {option.name}
                            </span>
                            {option.description ? (
                              <span className="block text-sm text-[#264D36]">
                                {option.description}
                              </span>
                            ) : null}
                          </div>

                          {active ? (
                            <span className="shrink-0 rounded-full bg-[#15B54D] px-3 py-1 text-xs font-semibold text-white">
                              Selected
                            </span>
                          ) : null}
                        </button>
                      );
                    })}
                  </div>
                </fieldset>
              ) : null}

              <FormError title="Setup not saved" message={formError} />
            </div>

            <div className="space-y-3 pt-1">
              <button
                type="button"
                onClick={finish}
                disabled={!level || complete.isPending}
                className="inline-flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-full border border-[#13502D] bg-[#15B54D] px-6 text-sm font-semibold text-white transition-all hover:bg-[#12A043] active:scale-[0.985] disabled:pointer-events-none disabled:opacity-50 focus-visible:ring-3 focus-visible:ring-[#15B54D]/50 focus-visible:outline-none"
              >
                {complete.isPending ? (
                  <Loader2 className="size-4 animate-spin" aria-hidden />
                ) : null}
                Continue to dashboard
              </button>
              <p className="text-center text-xs text-[#264D36]">
                You can change your level under My studies. Subjects are picked when you
                subscribe.
              </p>
            </div>
          </div>
        </Reveal>
      </main>
    </div>
  );
}
