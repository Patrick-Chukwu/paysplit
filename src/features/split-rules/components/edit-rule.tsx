"use client";

import { PageHeader } from "@/components/ui/page-header";
import { QueryState } from "@/components/ui/query-state";
import { Skeleton } from "@/components/ui/skeleton";
import { useSplitRule } from "../hooks";
import { SplitRuleEditor } from "./split-rule-editor";

/** Loads a rule and opens it in the split rule form. */
export function EditRule({ id }: { id: string }) {
  const rule = useSplitRule(id);
  return (
    <QueryState query={rule} loading={<Skeleton className="h-96 rounded-3xl" />} errorMessage="We could not load this rule. It may have been deleted.">
      {(data) => (
        <div className="mx-auto flex w-full max-w-2xl flex-col gap-6">
          <PageHeader
            title={`Edit ${data.name}`}
            breadcrumbs={[
              { label: "Split Rules", href: "/split-rules" },
              { label: data.name, href: `/split-rules/${data.id}` },
              { label: "Edit" },
            ]}
          />
          <SplitRuleEditor editing={data} />
        </div>
      )}
    </QueryState>
  );
}
