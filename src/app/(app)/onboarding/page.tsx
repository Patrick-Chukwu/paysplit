import type { Metadata } from "next";
import { PageHeader } from "@/components/ui/page-header";
import { OnboardingWizard } from "@/features/kyc/components/onboarding-wizard";

export const metadata: Metadata = { title: "Complete KYC · PaySplit" };

export default function OnboardingPage() {
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Complete KYC" breadcrumbs={[{ label: "Dashboard", href: "/dashboard" }, { label: "Onboarding" }]} />
      <OnboardingWizard />
    </div>
  );
}
