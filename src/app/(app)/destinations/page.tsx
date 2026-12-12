import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader } from "@/components/ui/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { DestinationsView } from "@/features/wallets/components/destinations-view";

export const metadata: Metadata = { title: "Destinations · PaySplit" };

export default function DestinationsPage() {
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Destinations" mobileTitle="centered" breadcrumbs={[{ label: "Dashboard", href: "/dashboard" }, { label: "Destinations" }]} />
      {/* The open tab comes from the URL, which is only known per request. */}
      <Suspense fallback={<Skeleton className="h-96 rounded-3xl" />}>
        <DestinationsView />
      </Suspense>
    </div>
  );
}
