"use client";

import { useQueryClient } from "@tanstack/react-query";
import { CircleCheckIcon } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { QueryState } from "@/components/ui/query-state";
import { Skeleton } from "@/components/ui/skeleton";
import { queryKeys } from "@/lib/query-keys";
import { useKycStatus, useSetupProgress } from "../hooks";
import type { KycStatusResponse, SetupProgressResponse } from "../types";
import { deriveVerificationState } from "../verification";
import { getWizardPosition, previousStep, type WizardStepId } from "../wizard";
import { IdentityStep } from "./identity-step";
import { LivenessStep } from "./liveness-step";
import { OnboardingLayout } from "./onboarding-layout";
import { ProfileStep } from "./profile-step";
import { VerificationBanner } from "./verification-banner";
import { VerificationResultDialog, type VerificationResult } from "./verification-result-dialog";

const STEP_HEADINGS: Record<WizardStepId, { title: string; description: string }> = {
  profile: { title: "Profile Basics", description: "Select your operating region and default currency for salary processing." },
  identity: {
    title: "Select Verification Region",
    description: "Provide government identification credentials corresponding to your country.",
  },
  liveness: {
    title: "Biometric Liveness Verification",
    description: "Ensure you are in good lighting. Look directly into the camera frame.",
  },
};

function WizardSkeleton() {
  return (
    <div className="grid gap-4 md:rounded-3xl md:border md:border-border md:bg-card md:p-4 lg:grid-cols-[minmax(0,4fr)_minmax(0,7fr)]">
      <Skeleton className="h-72 rounded-2xl lg:h-[46rem]" />
      <Skeleton className="h-[32rem] rounded-2xl lg:h-[46rem]" />
    </div>
  );
}

function DashboardButton({ label = "Go to Dashboard", href = "/dashboard" }: { label?: string; href?: string }) {
  return (
    <div className="mt-auto pt-10">
      <Button asChild size="lg" className="w-full">
        <Link href={href}>{label}</Link>
      </Button>
    </div>
  );
}

function Wizard({ kyc, progress }: { kyc: KycStatusResponse; progress: SetupProgressResponse }) {
  const queryClient = useQueryClient();
  const position = getWizardPosition(kyc, progress.onboarding);
  // A done step the user went back to with Previous; null shows where they resume.
  const [viewing, setViewing] = useState<WizardStepId | null>(null);
  const [result, setResult] = useState<VerificationResult | null>(null);

  const resumeStep = position.kind === "step" ? position.step : null;
  // The liveness step stays behind the result dialog, as in the frame.
  const shown: WizardStepId | null = result ? "liveness" : (viewing ?? resumeStep);
  const before = shown ? previousStep(shown) : null;

  function showResume() {
    setViewing(null);
  }

  /** Reads /kyc/status as refetched after the selfie, and opens the dialog only for a result the API has confirmed. */
  function handleSelfieChecked() {
    const fresh = queryClient.getQueryData<KycStatusResponse>(queryKeys.kyc.status());
    const state = fresh ? deriveVerificationState(fresh) : null;
    if (state === "approved" || state === "pending_review") {
      setResult(state);
    }
  }

  let heading: { title: string; description: string };
  let content;
  if (shown) {
    heading = STEP_HEADINGS[shown];
    content =
      shown === "profile" ? (
        <ProfileStep profile={kyc.steps.profile} onSaved={showResume} />
      ) : shown === "identity" ? (
        <IdentityStep kyc={kyc} completed={position.completed.has("identity")} onDone={showResume} />
      ) : (
        <LivenessStep onSubmitted={handleSelfieChecked} />
      );
  } else if (position.kind === "pending_review") {
    heading = { title: "Verification in review", description: "You have done everything needed for now." };
    content = <DashboardButton />;
  } else if (position.kind === "rejected") {
    heading = { title: "We could not verify you", description: "There are no verification attempts left on your account." };
    content = <VerificationBanner state="rejected" hideAction />;
  } else {
    heading = { title: "Identity Approved", description: "Your identity is verified. Set up your salary partitions next." };
    content = (
      <>
        <p className="flex items-center gap-3 text-base text-foreground">
          <CircleCheckIcon aria-hidden="true" className="size-6 shrink-0 text-green-500" />
          All three steps are complete.
        </p>
        <DashboardButton label="Continue to Setup Checklist" href="/dashboard?setup=1" />
      </>
    );
  }

  return (
    <>
      <OnboardingLayout
        stepKey={shown ?? position.kind}
        title={heading.title}
        description={heading.description}
        current={shown}
        completed={position.completed}
        onPrevious={before ? () => setViewing(before) : undefined}
      >
        {position.kind === "step" && position.verification === "action_required" && !viewing ? (
          <VerificationBanner state="action_required" hideAction className="mb-6" />
        ) : null}
        {/* Keyed so each step starts with fresh form state. */}
        <div key={shown ?? position.kind} className="flex flex-1 flex-col">
          {content}
        </div>
      </OnboardingLayout>
      <VerificationResultDialog
        result={result}
        method={kyc.steps.identity.method}
        onOpenChange={(open) => (open ? undefined : setResult(null))}
      />
    </>
  );
}

/**
 * The onboarding wizard. Its position comes from GET /kyc/status and GET
 * /setup/progress: each step saves, refetches them, and the wizard resumes at
 * the first step still incomplete. Previous only revisits done steps.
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
