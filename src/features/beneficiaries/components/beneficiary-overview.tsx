"use client";

import { EmptyState } from "@/components/ui/empty-state";
import { QueryState } from "@/components/ui/query-state";
import { Skeleton } from "@/components/ui/skeleton";
import { useBeneficiaryCount } from "../hooks";

/**
 * The beneficiaries tab body. It shows the empty state, or how many
 * beneficiaries are saved. The list itself waits for a sampled beneficiary
 * response, since none can be created before KYC on the test account.
 */
export function BeneficiaryOverview() {
  const count = useBeneficiaryCount();
  return (
    <QueryState
      query={count}
      loading={<Skeleton className="h-40 rounded-2xl" />}
      isEmpty={(total) => total === 0}
      empty={
        <EmptyState title="No Saved Beneficiary Yet" description="Beneficiaries are bank accounts a split rule can pay, such as rent or family support." />
      }
      errorMessage="We could not load your beneficiaries."
    >
      {(total) => (
        <p className="rounded-2xl border border-border bg-card p-6 text-sm text-foreground">
          You have {total} saved {total === 1 ? "beneficiary" : "beneficiaries"}.
        </p>
      )}
    </QueryState>
  );
}
