"use client";

import { useMutation } from "@tanstack/react-query";
import { PlusIcon, ShareIcon } from "lucide-react";
import Link from "next/link";
import { useSyncExternalStore } from "react";
import { toast } from "sonner";
import { buttonVariants } from "@/components/ui/button";
import { PendingButton } from "@/components/ui/pending-button";
import { NotificationBell } from "@/features/shell/components/notification-bell";
import { UserMenu } from "@/features/shell/components/user-menu";
import { apiClient } from "@/lib/api/client";
import { saveBlob } from "@/lib/download";
import { cn } from "@/lib/utils";
import { useDashboardSummary } from "../hooks";
import { NotificationCard } from "./notification-card";

const lagosHour = new Intl.DateTimeFormat("en-GB", { timeZone: "Africa/Lagos", hour: "numeric", hourCycle: "h23" });
const lagosDateParts = new Intl.DateTimeFormat("en-US", { timeZone: "Africa/Lagos", weekday: "long", day: "numeric", month: "long", year: "numeric" });
const ordinalRules = new Intl.PluralRules("en-US", { type: "ordinal" });
const ORDINAL_SUFFIX: Record<Intl.LDMLPluralRule, string> = { zero: "th", one: "st", two: "nd", few: "rd", many: "th", other: "th" };

function greetingFor(now: Date): string {
  const hour = Number(lagosHour.format(now));
  return hour < 12 ? "Good Morning" : hour < 17 ? "Good Afternoon" : "Good Evening";
}

/** The date as the design writes it: the weekday, then "December 25th, 2025", in Lagos time. */
function heroDate(now: Date): { weekday: string; rest: string } {
  const parts = Object.fromEntries(lagosDateParts.formatToParts(now).map((part) => [part.type, part.value]));
  const day = Number(parts.day);
  return { weekday: parts.weekday, rest: `${parts.month} ${day}${ORDINAL_SUFFIX[ordinalRules.select(day)]}, ${parts.year}` };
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

/** The dark greeting banner from the design, with the latest notifications and the export and create-wallet actions. */
export function DashboardHero() {
  const { data: summary } = useDashboardSummary();
  const now = useNow();
  const exportStatement = useMutation({
    mutationFn: downloadStatement,
    onError: () => toast.error("We could not export your statement. Please try again."),
  });

  const name = summary?.firstName;
  const greeting = now ? greetingFor(now) : "Hello";
  const date = now ? heroDate(now) : null;

  return (
    <section
      aria-labelledby="dashboard-greeting"
      // Full bleed: the negative margins cancel the page padding, as the frames run the banner edge to edge.
      className="-mx-4 -mt-6 flex flex-col justify-end gap-6 bg-linear-to-b from-black to-blue-850 px-4 pt-10 pb-6 text-white md:-mx-5 md:min-h-85 md:px-9 md:pb-5 lg:grid lg:grid-cols-[1fr_minmax(0,21rem)_1fr] lg:items-end"
    >
      <div className="flex items-center gap-3">
        {/* The top bar is hidden on mobile, so the account menu and bell sit in the hero as the mobile frame shows. */}
        <div className="md:hidden">
          <UserMenu />
        </div>
        <div className="flex flex-col gap-1">
          <h1 id="dashboard-greeting" className="text-2xl md:text-3xl">
            {greeting}
            {name ? `, ${name}` : ""}!
          </h1>
          <p className="text-sm text-gray-300">
            {date ? (
              <>
                <span className="font-semibold text-white">{date.weekday},</span> {date.rest}
              </>
            ) : (
              " "
            )}
          </p>
        </div>
        <div className="ml-auto md:hidden">
          <NotificationBell />
        </div>
      </div>
      <div className="lg:-mb-5 lg:self-end">
        <NotificationCard />
      </div>
      <div className="flex flex-wrap gap-3 lg:justify-end">
        <PendingButton
          variant="outline"
          size="lg"
          className="border-white/40 bg-white/5 text-white hover:bg-white/10 hover:text-white"
          onClick={() => exportStatement.mutate()}
          pending={exportStatement.isPending}
          pendingLabel="Exporting…"
        >
          Export
          <ShareIcon aria-hidden="true" />
        </PendingButton>
        <Link href="/destinations" className={cn(buttonVariants({ size: "lg" }))}>
          <PlusIcon aria-hidden="true" />
          Create Wallet
        </Link>
      </div>
    </section>
  );
}
