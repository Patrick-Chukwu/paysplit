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
    <Tabs value={tab} onValueChange={changeTab} className="flex flex-col gap-6 md:rounded-3xl md:border md:border-border md:bg-card md:p-4">
      {/* The frames put the open tab's action in the tab row: centred under the tabs on mobile, at the right on desktop. */}
      <div className="flex flex-col items-center gap-4 md:flex-row md:items-start md:justify-between">
        <TabsList aria-label="Destination type" className="h-auto rounded-2xl bg-card p-1.5 md:rounded-xl md:bg-muted md:p-1">
          {(
            [
              { value: "wallets", label: "Wallets" },
              { value: "beneficiaries", label: "Beneficiary" },
            ] as const
          ).map((item) => (
            <TabsTrigger
              key={item.value}
              value={item.value}
              className="h-10 rounded-xl px-8 text-base data-[state=active]:bg-primary data-[state=active]:text-primary-foreground md:h-9 md:rounded-lg md:px-3 md:text-sm md:data-[state=active]:bg-card md:data-[state=active]:font-semibold md:data-[state=active]:text-foreground"
            >
              {item.label}
            </TabsTrigger>
          ))}
        </TabsList>
        {tab === "wallets" ? <CreateWalletDialog /> : <AddBeneficiaryDialog />}
      </div>
      <TabsContent value="wallets" className="flex flex-col gap-6">
        <h2 className="sr-only">Your wallets</h2>
        <WalletList />
      </TabsContent>
      <TabsContent value="beneficiaries" className="flex flex-col gap-6">
        <h2 className="sr-only">Your beneficiaries</h2>
        <BeneficiaryOverview />
      </TabsContent>
    </Tabs>
  );
}
