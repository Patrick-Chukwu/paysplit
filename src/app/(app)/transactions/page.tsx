import type { Metadata } from "next";
import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { TransactionsView } from "@/features/transactions/components/transactions-view";

export const metadata: Metadata = { title: "Transactions · PaySplit" };

export default function TransactionsPage() {
  return (
    // Filters live in the URL, which is only known per request.
    <Suspense fallback={<Skeleton className="h-[32rem] rounded-3xl" />}>
      <TransactionsView />
    </Suspense>
  );
}
