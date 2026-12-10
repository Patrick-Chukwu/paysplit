"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AddBeneficiaryDialog } from "@/features/beneficiaries/components/add-beneficiary-dialog";
import { BeneficiaryOverview } from "@/features/beneficiaries/components/beneficiary-overview";
import { CreateWalletDialog } from "./create-wallet-dialog";
import { WalletList } from "./wallet-list";

type DestinationTab = "wallets" | "beneficiaries";

/** Wallets and beneficiaries, split by tabs as in the design. The open tab is kept in the URL. */
export function DestinationsView() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const tab: DestinationTab = searchParams.get("tab") === "beneficiaries" ? "beneficiaries" : "wallets";

  function changeTab(value: string) {
    const params = new URLSearchParams(searchParams);
    params.set("tab", value);
    router.replace(`${pathname}?${params}`, { scroll: false });
  }

  return (
    <Tabs value={tab} onValueChange={changeTab} className="flex flex-col gap-6 rounded-3xl border border-border bg-card p-4 sm:p-6">
      <TabsList aria-label="Destination type" className="h-11 self-start rounded-xl bg-muted p-1">
        <TabsTrigger value="wallets" className="h-9 rounded-lg px-4 text-sm data-[state=active]:font-semibold">
          Wallets
        </TabsTrigger>
        <TabsTrigger value="beneficiaries" className="h-9 rounded-lg px-4 text-sm data-[state=active]:font-semibold">
          Beneficiaries
        </TabsTrigger>
      </TabsList>
      <TabsContent value="wallets" className="flex flex-col gap-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h2 className="text-lg text-foreground">Your wallets</h2>
          <CreateWalletDialog />
        </div>
        <WalletList />
      </TabsContent>
      <TabsContent value="beneficiaries" className="flex flex-col gap-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <h2 className="text-lg text-foreground">Your beneficiaries</h2>
          <AddBeneficiaryDialog />
        </div>
        <BeneficiaryOverview />
      </TabsContent>
    </Tabs>
  );
}
