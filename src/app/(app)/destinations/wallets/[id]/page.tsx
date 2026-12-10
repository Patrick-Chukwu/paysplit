import type { Metadata } from "next";
import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { WalletDetail } from "@/features/wallets/components/wallet-detail";

export const metadata: Metadata = { title: "Wallet · PaySplit" };

async function WalletDetailForRequest({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <WalletDetail id={id} />;
}

export default function WalletPage({ params }: PageProps<"/destinations/wallets/[id]">) {
  return (
    <Suspense fallback={<Skeleton className="h-96 rounded-3xl" />}>
      <WalletDetailForRequest params={params} />
    </Suspense>
  );
}
