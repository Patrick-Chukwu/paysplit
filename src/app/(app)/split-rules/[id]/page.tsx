import type { Metadata } from "next";
import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { RuleDetail } from "@/features/split-rules/components/rule-detail";

export const metadata: Metadata = { title: "Split rule · PaySplit" };

async function RuleDetailForRequest({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <RuleDetail id={id} />;
}

export default function SplitRulePage({ params }: PageProps<"/split-rules/[id]">) {
  return (
    <Suspense fallback={<Skeleton className="h-96 rounded-3xl" />}>
      <RuleDetailForRequest params={params} />
    </Suspense>
  );
}
