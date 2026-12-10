import type { ReactNode } from "react";

/** The heading and description at the top of each onboarding step, as in the KYC designs. */
export function StepFrame({ title, description, children }: { title: string; description: string; children: ReactNode }) {
  return (
    <section aria-labelledby="onboarding-step-title" className="flex flex-col gap-8">
      <div className="flex flex-col gap-2">
        <h2 id="onboarding-step-title" className="text-2xl font-medium text-foreground sm:text-3xl">
          {title}
        </h2>
        <p className="text-base text-muted-foreground">{description}</p>
      </div>
      {children}
    </section>
  );
}
