import { ArrowRightIcon } from "lucide-react";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { VERIFICATION_COPY, verificationNextStep, type VerificationState } from "../verification";
import { VerificationBadge } from "./verification-badge";

type VerificationBannerProps = {
  state: VerificationState;
  /** Hide the link, for example on the onboarding page itself. */
  hideAction?: boolean;
  className?: string;
};

/**
 * Explains the user's verification state and links to the next step. Renders
 * nothing once the user is approved. Matches the "Complete Onboarding" banner
 * in the dashboard design.
 */
export function VerificationBanner({ state, hideAction = false, className }: VerificationBannerProps) {
  if (state === "approved") {
    return null;
  }
  const nextStep = hideAction ? null : verificationNextStep(state);
  return (
    <section
      aria-label="Verification status"
      className={cn(
        "flex flex-col gap-4 rounded-2xl border border-blue-200 bg-blue-50/60 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-6",
        className,
      )}
    >
      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-base font-semibold text-blue-700">
            {state === "pending_review" ? "Verification in review" : "Complete onboarding"}
          </h2>
          <VerificationBadge state={state} />
        </div>
        <p className="text-sm text-foreground">{VERIFICATION_COPY[state].description}</p>
      </div>
      {nextStep ? (
        <Link href={nextStep.href} className={cn(buttonVariants({ size: "lg" }), "shrink-0")}>
          {nextStep.label}
          <ArrowRightIcon aria-hidden="true" />
        </Link>
      ) : null}
    </section>
  );
}
