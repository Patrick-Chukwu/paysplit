"use client";

import { UsersIcon } from "lucide-react";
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
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-border bg-card p-10 text-center">
          <UsersIcon aria-hidden="true" className="size-8 text-muted-foreground" />
          <h3 className="text-lg font-medium text-foreground">No saved beneficiary yet</h3>
          <p className="max-w-sm text-sm text-muted-foreground">Beneficiaries are bank accounts a split rule can pay, such as rent or family support.</p>
        </div>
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
