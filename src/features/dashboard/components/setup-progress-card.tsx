"use client";

import { ArrowRightIcon, CheckIcon, CircleIcon } from "lucide-react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { buttonVariants } from "@/components/ui/button";
import { ProgressBar } from "@/components/ui/progress-bar";
import { useSetupProgress } from "@/features/kyc/hooks";
import { SETUP_STEPS } from "@/features/setup/steps";
import { cn } from "@/lib/utils";

/** The step names as the card lists them. */
const ITEM_LABELS = {
  income: "Salary details",
  wallet: "First wallet",
  beneficiary: "First beneficiary",
  rule: "First split rule",
} as const;

/**
 * "Complete your account setup": how far onboarding has got and which setup
 * steps are left, with a link that opens the checklist. Hidden once setup is
 * complete or while progress loads, since the rest of the dashboard does not
 * depend on it.
 */
export function SetupProgressCard() {
  const { data } = useSetupProgress();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  if (!data || data.onboarding.setupChecklist.completed) {
    return null;
  }
  const { setupChecklist, progress } = data.onboarding;
  const params = new URLSearchParams(searchParams);
  params.set("setup", "1");

  return (
    <section aria-labelledby="setup-progress-title" className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h2 id="setup-progress-title" className="text-base font-semibold text-foreground">
            Complete your account setup
          </h2>
          <p className="text-sm text-muted-foreground">{progress.percent}% done</p>
        </div>
        <Link href={`${pathname}?${params}`} scroll={false} className={cn(buttonVariants({ size: "lg" }), "shrink-0")}>
          Continue setup
          <ArrowRightIcon aria-hidden="true" />
        </Link>
      </div>
      <ProgressBar value={progress.percent} label="Account setup" valueText={`${progress.percent}% done`} className="h-2" />
      <ul className="grid gap-2 text-sm sm:grid-cols-4">
        {SETUP_STEPS.map((step) => {
          const done = setupChecklist[step.flag];
          return (
            <li key={step.id} className={cn("flex items-center gap-2", done ? "text-foreground" : "text-muted-foreground")}>
              {done ? (
                <CheckIcon aria-hidden="true" className="size-4 shrink-0 text-green-700" strokeWidth={3} />
              ) : (
                <CircleIcon aria-hidden="true" className="size-4 shrink-0" />
              )}
              {ITEM_LABELS[step.id]}
              <span className="sr-only">{done ? ", done" : ", to do"}</span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
