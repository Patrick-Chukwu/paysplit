import type { Metadata } from "next";
import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { EditRule } from "@/features/split-rules/components/edit-rule";

export const metadata: Metadata = { title: "Edit split rule · PaySplit" };

async function EditRuleForRequest({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <EditRule id={id} />;
}

export default function EditSplitRulePage({ params }: PageProps<"/split-rules/[id]/edit">) {
  return (
    <Suspense fallback={<Skeleton className="h-96 rounded-3xl" />}>
      <EditRuleForRequest params={params} />
    </Suspense>
  );
}
