"use client";

import { CheckIcon, StarIcon } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { QueryState } from "@/components/ui/query-state";
import { Skeleton } from "@/components/ui/skeleton";
import { StatusBurst } from "@/components/ui/status-burst";
import { useCurrentSession } from "../hooks";
import { AuthModal, AuthModalActions, AuthModalBody } from "./auth-modal";

const STEPS: readonly { label: string; title: string; detail: string; href?: string }[] = [
  { label: "Step 1", title: "Profile & Identity Verification", detail: "Biometric liveness" },
  // Opens the setup checklist on the dashboard.
  { label: "Step 2", title: "Setup Checklist", detail: "Income, vaults & rules", href: "/dashboard?setup=1" },
];

function WelcomeIcon() {
  return (
    <StatusBurst className="-mt-7">
      <CheckIcon strokeWidth={3.5} />
    </StatusBurst>
  );
}

function WelcomeSkeleton() {
  return (
    <>
      <AuthModalBody className="pt-2">
        <Skeleton className="mx-auto h-4 w-full max-w-md" />
        <div className="mt-3 grid gap-4 sm:grid-cols-2">
          <Skeleton className="h-32 rounded-2xl" />
          <Skeleton className="h-32 rounded-2xl" />
        </div>
      </AuthModalBody>
      <AuthModalActions className="mt-5">
        <Skeleton className="h-control flex-1 rounded-control" />
        <Skeleton className="h-control flex-1 rounded-control" />
      </AuthModalActions>
    </>
  );
}

/**
 * Shown after sign-up, and after sign-in while KYC is still to do: greets the
 * user by first name and offers KYC or the dashboard.
 */
export function WelcomeModal() {
  const session = useCurrentSession();
  const firstName = session.data?.user.firstName;

  return (
    <AuthModal
      size="wide"
      showClose={false}
      icon={<WelcomeIcon />}
      title={firstName ? `Welcome to PaySplit, ${firstName}` : "Welcome to PaySplit"}
    >
      {/* Pads the shared error panel, which has no margin of its own, away from the modal's edges. */}
      <div className="[&>[role=alert]]:mx-6 [&>[role=alert]]:mt-5">
        <QueryState
          query={session}
          loading={<WelcomeSkeleton />}
          errorMessage="We could not load your account. Check your connection and try again."
        >
          {() => (
            <>
              <AuthModalBody className="pt-1">
                <p className="mx-auto max-w-lg text-center text-sm text-muted-foreground">
                  Your account and security credentials are confirmed. Let&apos;s personalise your profile and set up your salary
                  partitions in under 3 minutes.
                </p>
                <ol className="mt-3 grid gap-4 sm:grid-cols-2">
                  {STEPS.map((step) => (
                    <li key={step.label} className="relative flex flex-col items-start gap-1 rounded-2xl border border-border p-6">
                      <span className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-xs text-slate-600">
                        <StarIcon aria-hidden="true" className="size-3.5 fill-current" />
                        {step.label}
                      </span>
                      <h2 className="text-lg font-semibold text-foreground">
                        {step.href ? (
                          // The whole card is clickable through the link's stretched hit area.
                          <Link
                            href={step.href}
                            className="rounded-sm outline-none after:absolute after:inset-0 after:rounded-2xl hover:underline focus-visible:ring-3 focus-visible:ring-ring"
                          >
                            {step.title}
                          </Link>
                        ) : (
                          step.title
                        )}
                      </h2>
                      <p className="text-sm text-muted-foreground">{step.detail}</p>
                    </li>
                  ))}
                </ol>
              </AuthModalBody>
              <AuthModalActions className="mt-5 flex-col sm:flex-row">
                <Button asChild variant="outline" size="lg" className="flex-1 bg-card font-normal">
                  <Link href="/dashboard">Go to Dashboard</Link>
                </Button>
                <Button asChild size="lg" className="flex-1 font-normal">
                  <Link href="/onboarding">Continue to KYC</Link>
                </Button>
              </AuthModalActions>
            </>
          )}
        </QueryState>
      </div>
    </AuthModal>
  );
}
