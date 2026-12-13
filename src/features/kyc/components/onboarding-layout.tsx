"use client";

import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, type ReactNode } from "react";
import type { WizardStepId } from "../wizard";
import { WizardStepper } from "./wizard-stepper";

type OnboardingLayoutProps = {
  /** Changes whenever a different step is shown; focus then moves to its heading. */
  stepKey: string;
  title: string;
  description: string;
  current: WizardStepId | null;
  completed: ReadonlySet<WizardStepId>;
  /** Shows the step before. Omitted on the first step, where Previous is disabled. */
  onPrevious?: () => void;
  children: ReactNode;
};

const navLinkClass = "flex min-h-11 items-center gap-1.5 rounded-lg px-1 text-base outline-none focus-visible:ring-3 focus-visible:ring-ring";

/**
 * The "Complete KYC" card: the stepper on a light blue panel on the left, and
 * on the right Previous and Skip step above the current step's heading and
 * form. Skip step only leaves for the dashboard; progress is already saved.
 */
export function OnboardingLayout({ stepKey, title, description, current, completed, onPrevious, children }: OnboardingLayoutProps) {
  const headingRef = useRef<HTMLHeadingElement>(null);
  const shownKey = useRef(stepKey);

  // Focus follows a change of step, but not the first render, so arriving on
  // the page does not jump past the page title.
  useEffect(() => {
    if (shownKey.current !== stepKey) {
      shownKey.current = stepKey;
      headingRef.current?.focus();
    }
  }, [stepKey]);

  return (
    <div className="grid gap-4 md:rounded-3xl md:border md:border-border md:bg-card md:p-4 lg:grid-cols-[minmax(0,4fr)_minmax(0,7fr)]">
      <aside aria-label="Your progress" className="flex flex-col items-center rounded-2xl bg-linear-to-b from-blue-50 to-card px-6 py-8 lg:pt-9">
        <Image
          src="/onboarding/id-cards.png"
          alt=""
          width={80}
          height={105}
          className="hidden grayscale lg:block"
        />
        <div className="lg:mt-20">
          <WizardStepper current={current} completed={completed} />
        </div>
        <p className="mt-10 max-w-80 text-center text-base text-foreground lg:mt-14">
          We&apos;ll use this number for verification and messages about your account.
        </p>
      </aside>

      <div className="flex flex-col rounded-2xl border border-border bg-off-white-dim">
        <div className="flex items-center justify-between px-5 py-1.5">
          <button
            type="button"
            onClick={onPrevious}
            disabled={!onPrevious}
            className={`${navLinkClass} text-foreground hover:underline disabled:cursor-not-allowed disabled:text-gray-700 disabled:no-underline`}
          >
            <ChevronLeftIcon aria-hidden="true" className="size-5" />
            Previous
          </button>
          <Link href="/dashboard" aria-label="Skip step and finish later" className={`${navLinkClass} text-primary hover:underline`}>
            Skip step
            <ChevronRightIcon aria-hidden="true" className="size-5" />
          </Link>
        </div>
        <section
          aria-labelledby="onboarding-step-title"
          className="mx-2 mb-2 flex flex-1 flex-col rounded-2xl border border-border bg-card px-5 py-8 sm:px-10 lg:min-h-172 lg:px-17 lg:py-17"
        >
          <div className="flex flex-col gap-1">
            <h2 id="onboarding-step-title" ref={headingRef} tabIndex={-1} className="rounded-sm text-2xl font-medium text-foreground outline-none focus-visible:ring-3 focus-visible:ring-ring sm:text-3xl">
              {title}
            </h2>
            <p className="text-base text-muted-foreground sm:text-lg">{description}</p>
          </div>
          <div className="mt-8 flex flex-1 flex-col sm:mt-11">{children}</div>
        </section>
      </div>
    </div>
  );
}
