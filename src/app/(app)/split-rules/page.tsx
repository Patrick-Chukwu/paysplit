import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader } from "@/components/ui/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { AllocationOverview } from "@/features/split-rules/components/allocation-overview";
import { NewRuleLink } from "@/features/split-rules/components/new-rule-link";
import { RuleList } from "@/features/split-rules/components/rule-list";

export const metadata: Metadata = { title: "Split Rules · PaySplit" };

export default function SplitRulesPage() {
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Split Rules" mobileTitle="centered" breadcrumbs={[{ label: "Dashboard", href: "/dashboard" }, { label: "Split Rules" }]} actions={<NewRuleLink />} />
      <div className="flex flex-col gap-6 md:rounded-3xl md:border md:border-border md:bg-card md:p-4">
        <AllocationOverview />
        {/* The status filter and page come from the URL, which is only known per request. */}
        <Suspense fallback={<Skeleton className="h-64 rounded-2xl" />}>
          <RuleList />
        </Suspense>
      </div>
    </div>
  );
}
