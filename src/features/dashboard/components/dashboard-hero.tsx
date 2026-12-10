"use client";

import { useMutation } from "@tanstack/react-query";
import { PlusIcon, ShareIcon } from "lucide-react";
import Link from "next/link";
import { useSyncExternalStore } from "react";
import { toast } from "sonner";
import { buttonVariants } from "@/components/ui/button";
import { PendingButton } from "@/components/ui/pending-button";
import { apiClient } from "@/lib/api/client";
import { saveBlob } from "@/lib/download";
import { cn } from "@/lib/utils";
import { useDashboardSummary } from "../hooks";

const lagosHour = new Intl.DateTimeFormat("en-GB", { timeZone: "Africa/Lagos", hour: "numeric", hourCycle: "h23" });
const lagosLongDate = new Intl.DateTimeFormat("en-GB", { timeZone: "Africa/Lagos", weekday: "long", day: "numeric", month: "long", year: "numeric" });

function greetingFor(now: Date): string {
  const hour = Number(lagosHour.format(now));
  return hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
}

const subscribeToNothing = () => () => undefined;

/**
 * The current time, or null during server rendering and hydration. The time
 * of day changes the greeting, so reading it only in the browser keeps the
 * server and client renders identical.
 */
function useNow(): Date | null {
  const isBrowser = useSyncExternalStore(
    subscribeToNothing,
    () => true,
    () => false,
  );
  return isBrowser ? new Date() : null;
}

async function downloadStatement() {
  const { blob, filename } = await apiClient.download("/transactions/export");
  saveBlob(blob, filename ?? "paysplit-statement.csv");
}

/** The dark greeting banner from the design, with the export and create-wallet actions. */
export function DashboardHero() {
  const { data: summary } = useDashboardSummary();
  const now = useNow();
  const exportStatement = useMutation({
    mutationFn: downloadStatement,
    onError: () => toast.error("We could not export your statement. Please try again."),
  });

  const name = summary?.firstName;
  const greeting = now ? greetingFor(now) : "Hello";

  return (
    <section
      aria-labelledby="dashboard-greeting"
      className="flex flex-col gap-6 rounded-3xl bg-gradient-to-br from-black via-blue-850 to-blue-800 p-6 text-white sm:flex-row sm:items-end sm:justify-between sm:p-8"
    >
      <div className="flex flex-col gap-2">
        <h1 id="dashboard-greeting" className="text-3xl sm:text-5xl">
          {greeting}
          {name ? `, ${name}` : ""}!
        </h1>
        <p className="text-base text-gray-150">{now ? lagosLongDate.format(now) : " "}</p>
      </div>
      <div className="flex flex-wrap gap-3">
        <PendingButton
          variant="outline"
          size="lg"
          className="border-white/40 bg-transparent text-white hover:bg-white/10 hover:text-white"
          onClick={() => exportStatement.mutate()}
          pending={exportStatement.isPending}
          pendingLabel="Exporting…"
        >
          Export
          <ShareIcon aria-hidden="true" />
        </PendingButton>
        <Link href="/destinations" className={cn(buttonVariants({ size: "lg" }))}>
          <PlusIcon aria-hidden="true" />
          Create wallet
        </Link>
      </div>
    </section>
  );
}
