"use client";

import { ArrowRightIcon, CircleCheckIcon, XIcon } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Button, buttonVariants } from "@/components/ui/button";
import { Popover, PopoverClose, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import type { Onboarding } from "@/features/auth/types";
import { useSetupProgress, useVerificationState } from "@/features/kyc/hooks";
import { VERIFICATION_COPY } from "@/features/kyc/verification";
import { cn } from "@/lib/utils";

const DEFAULT_COPY = "Verify your account to unlock splitting and get a dedicated account number";

/** The percent ring at the top of the panel. */
function ProgressRing({ percent }: { percent: number }) {
  const radius = 40;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, percent));
  return (
    <div className="relative size-28 shrink-0">
      <svg viewBox="0 0 100 100" aria-hidden="true" className="size-full -rotate-90">
        <circle cx="50" cy="50" r={radius} fill="none" strokeWidth={16} className="stroke-blue-50" />
        <circle
          cx="50"
          cy="50"
          r={radius}
          fill="none"
          strokeWidth={16}
          strokeDasharray={`${(clamped / 100) * circumference} ${circumference}`}
          className="stroke-primary"
        />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center text-xl text-foreground">
        {clamped}%<span className="sr-only"> complete</span>
      </span>
    </div>
  );
}

type Row = { title: string; detail: string; done: boolean; href?: string };

function SetupRow({ row }: { row: Row }) {
  return (
    <li className="flex items-center justify-between gap-3 rounded-2xl border border-border p-4">
      <span className="flex flex-col gap-1">
        <span className="text-lg text-foreground">{row.title}</span>
        <span className="text-sm text-gray-700">{row.detail}</span>
      </span>
      {row.done ? (
        <span className="flex shrink-0 items-center gap-1.5 rounded-full bg-gray-100 px-3 py-1 text-sm text-gray-700">
          <CircleCheckIcon aria-hidden="true" className="size-4 text-green-700" />
          Done
        </span>
      ) : row.href ? (
        // Following a step closes the panel, so the checklist modal or onboarding page is what has focus next.
        <PopoverClose asChild>
          <Link href={row.href} className={cn(buttonVariants({ size: "md" }), "shrink-0")}>
            Start<span className="sr-only"> {row.title}</span>
          </Link>
        </PopoverClose>
      ) : null}
    </li>
  );
}

/**
 * "Complete Onboarding": a banner while KYC or setup is unfinished, whose
 * button opens a panel with the overall percent and each part, done or with
 * a Start link. Everything comes from GET /setup/progress.
 */
export function OnboardingBanner() {
  const { data } = useSetupProgress();
  const verification = useVerificationState();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  if (!data) {
    return null;
  }
  const { progress } = data.onboarding;
  if (progress.kycCompleted && progress.setupCompleted) {
    return null;
  }

  const setupParams = new URLSearchParams(searchParams);
  setupParams.set("setup", "1");
  // A check in progress or one that failed says so, in the words the rest of the app uses.
  const copy =
    verification === "pending_review" || verification === "action_required" || verification === "rejected"
      ? VERIFICATION_COPY[verification].description
      : progress.kycCompleted
        ? "Add your salary source and set your first rule to start splitting."
        : DEFAULT_COPY;

  const rows: Row[] = rowsFor(data.onboarding, `${pathname}?${setupParams}`);

  return (
    <section
      aria-labelledby="onboarding-banner-title"
      className="flex flex-col gap-4 rounded-2xl border border-blue-200 bg-linear-to-r from-blue-50 to-blue-25 p-4 sm:flex-row sm:items-center sm:justify-between sm:px-6"
    >
      <div className="flex items-center gap-4">
        <Image src="/onboarding/id-cards.png" alt="" width={34} height={45} className="hidden sm:block" />
        <div className="flex flex-col gap-1">
          <h2 id="onboarding-banner-title" className="text-base font-semibold text-blue-700">
            Complete Onboarding
          </h2>
          <p className="text-sm text-foreground">{copy}</p>
        </div>
      </div>
      <Popover modal>
        <PopoverTrigger asChild>
          <Button size="lg" className="shrink-0 font-normal">
            Complete Onboarding
            <ArrowRightIcon aria-hidden="true" />
          </Button>
        </PopoverTrigger>
        <PopoverContent aria-labelledby="onboarding-panel-title" className="bg-off-white p-3">
          <div className="flex items-center justify-between px-2 pb-3">
            <p className="text-lg text-foreground">Complete Onboarding</p>
            <PopoverClose aria-label="Close" className="flex size-8 items-center justify-center rounded-lg outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring">
              <XIcon aria-hidden="true" className="size-5" />
            </PopoverClose>
          </div>
          <div className="flex flex-col gap-4 rounded-2xl bg-card p-4">
            <div className="flex items-center gap-4 border-b border-border pb-4">
              <div className="flex flex-1 flex-col gap-2">
                <h2 id="onboarding-panel-title" className="text-2xl font-semibold text-foreground">
                  Complete your account setup
                </h2>
                <p className="text-sm text-foreground">{DEFAULT_COPY}.</p>
              </div>
              <ProgressRing percent={progress.percent} />
            </div>
            <ul className="flex flex-col gap-3">
              {rows.map((row) => (
                <SetupRow key={row.title} row={row} />
              ))}
            </ul>
          </div>
        </PopoverContent>
      </Popover>
    </section>
  );
}

function rowsFor(onboarding: Onboarding, setupHref: string): Row[] {
  return [
    { title: "Signup Account", detail: "Create your Paysplit account", done: onboarding.progress.signupCompleted },
    { title: "Complete KYC", detail: "Verify using a government-issued ID", done: onboarding.progress.kycCompleted, href: "/onboarding" },
    { title: "Setup Checklist", detail: "Add salary source and set your first rule.", done: onboarding.progress.setupCompleted, href: setupHref },
  ];
}
