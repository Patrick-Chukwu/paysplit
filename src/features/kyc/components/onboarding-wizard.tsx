"use client";

import { CircleCheckIcon } from "lucide-react";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { QueryState } from "@/components/ui/query-state";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { useKycStatus, useSetupProgress } from "../hooks";
import type { KycStatusResponse, SetupProgressResponse } from "../types";
import { getWizardPosition, type WizardPosition } from "../wizard";
import { IdentityStep } from "./identity-step";
import { IncomeStep } from "./income-step";
import { LivenessStep } from "./liveness-step";
import { ProfileStep } from "./profile-step";
import { StepFrame } from "./step-frame";
import { VerificationBanner } from "./verification-banner";
import { WizardStepper } from "./wizard-stepper";

function WizardSkeleton() {
  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
      <Skeleton className="h-72 rounded-2xl lg:h-[32rem]" />
      <Skeleton className="h-[32rem] rounded-2xl" />
    </div>
  );
}

function CurrentStep({ position, kyc }: { position: WizardPosition; kyc: KycStatusResponse }) {
  switch (position.kind) {
    case "pending_review":
      return (
        <StepFrame title="Verification in review" description="You have done everything needed for now.">
          <VerificationBanner state="pending_review" hideAction />
          <Link href="/dashboard" className={cn(buttonVariants({ variant: "outline", size: "lg" }), "w-full")}>
            Go to dashboard
          </Link>
        </StepFrame>
      );
    case "rejected":
      return (
        <StepFrame title="We could not verify you" description="There are no verification attempts left on your account.">
          <VerificationBanner state="rejected" hideAction />
        </StepFrame>
      );
    case "complete":
      return (
        <StepFrame title="You're all set" description="Your identity is verified and your salary details are saved.">
          <CircleCheckIcon aria-hidden="true" className="size-12 text-success" />
          <Link href="/dashboard" className={cn(buttonVariants({ size: "lg" }), "w-full")}>
            Go to dashboard
          </Link>
        </StepFrame>
      );
    case "step":
      switch (position.step) {
        case "profile":
          return <ProfileStep profile={kyc.steps.profile} />;
        case "identity":
          return <IdentityStep kyc={kyc} />;
        case "liveness":
          return <LivenessStep />;
        case "income":
          return <IncomeStep />;
      }
  }
}

function Wizard({ kyc, progress }: { kyc: KycStatusResponse; progress: SetupProgressResponse }) {
  const position = getWizardPosition(kyc, progress.onboarding);
  const currentStep = position.kind === "step" ? position.step : null;
  return (
    <div className="grid gap-6 md:rounded-3xl md:border md:border-border md:bg-card md:p-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
      <aside className="rounded-2xl bg-gradient-to-b from-blue-50 to-card p-6 sm:p-8">
        <WizardStepper current={currentStep} completed={position.completed} />
        <p className="mt-8 text-sm text-muted-foreground">
          Your progress is saved after each step, so you can leave and come back.
        </p>
      </aside>
      <div className="flex flex-col gap-6 rounded-2xl border border-border p-6 sm:p-10">
        {position.kind === "step" && position.verification === "action_required" ? (
          <VerificationBanner state="action_required" hideAction />
        ) : null}
        {/* Keyed so each step starts with fresh state when the wizard moves on. */}
        <CurrentStep key={currentStep ?? position.kind} position={position} kyc={kyc} />
      </div>
    </div>
  );
}

/**
 * The onboarding wizard. Its position comes entirely from GET /kyc/status and
 * GET /setup/progress: each step saves, refetches them, and the wizard moves
 * to the first step that is still incomplete.
 */
export function OnboardingWizard() {
  const kyc = useKycStatus();
  const progress = useSetupProgress();
  const both = {
    data: kyc.data && progress.data ? { kyc: kyc.data, progress: progress.data } : undefined,
    isPending: kyc.isPending || progress.isPending,
    isError: kyc.isError || progress.isError,
    refetch: () => Promise.all([kyc.refetch(), progress.refetch()]),
  };
  return (
    <QueryState query={both} loading={<WizardSkeleton />} errorMessage="We could not load your onboarding progress.">
      {({ kyc: kycData, progress: progressData }) => <Wizard kyc={kycData} progress={progressData} />}
    </QueryState>
  );
}
