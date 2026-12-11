import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader } from "@/components/ui/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { SplitRuleEditor } from "@/features/split-rules/components/split-rule-editor";

export const metadata: Metadata = { title: "Create split rule · PaySplit" };

async function EditorForRequest({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const params = await searchParams;
  const walletId = typeof params.walletId === "string" ? params.walletId : undefined;
  const beneficiaryId = typeof params.beneficiaryId === "string" ? params.beneficiaryId : undefined;
  const initialDestination = walletId
    ? { type: "wallet" as const, id: walletId }
    : beneficiaryId
      ? { type: "beneficiary" as const, id: beneficiaryId }
      : undefined;
  return <SplitRuleEditor initialDestination={initialDestination} />;
}

export default function NewSplitRulePage({ searchParams }: PageProps<"/split-rules/new">) {
  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-6">
      <PageHeader
        title="Create split rule"
        breadcrumbs={[{ label: "Split Rules", href: "/split-rules" }, { label: "Create split rule" }]}
      />
      <p className="-mt-3 text-sm text-muted-foreground">Configure how each salary is distributed when it arrives.</p>
      {/* ?walletId= and ?beneficiaryId= are only known per request. */}
      <Suspense fallback={<Skeleton className="h-96 rounded-3xl" />}>
        <EditorForRequest searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
