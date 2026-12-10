"use client";

import { CopyButton } from "@/components/ui/copy-button";
import { Skeleton } from "@/components/ui/skeleton";
import { useProfile } from "../hooks";
import { UserAvatar } from "./user-avatar";

const monthYearFormatter = new Intl.DateTimeFormat("en-NG", { month: "long", year: "numeric", timeZone: "Africa/Lagos" });

/** The user's photo, name, tier, account ID and join date at the top of settings. */
export function ProfileSummaryCard() {
  const profile = useProfile();

  if (profile.isPending) {
    return (
      <div aria-busy="true" aria-label="Loading your profile" className="flex flex-col gap-4 rounded-2xl bg-blue-50 p-4">
        <div className="flex items-center gap-4">
          <Skeleton className="size-16 rounded-full" />
          <Skeleton className="h-6 w-40" />
        </div>
        <Skeleton className="h-5 w-full" />
        <Skeleton className="h-5 w-full" />
      </div>
    );
  }
  if (!profile.data) {
    return <p className="rounded-2xl bg-blue-50 p-4 text-sm text-foreground">Your profile summary is unavailable right now.</p>;
  }

  const { user, accountId, memberSince, tier } = profile.data;
  return (
    <div className="flex flex-col gap-4 rounded-2xl bg-gradient-to-b from-blue-50 to-card p-4">
      <div className="flex items-center gap-4">
        <UserAvatar firstName={user.firstName} lastName={user.lastName} imageUrl={user.profileImageUrl} className="size-16 text-lg" />
        <div className="flex min-w-0 flex-col">
          <p className="truncate text-xl text-foreground">
            {user.firstName} {user.lastName}
          </p>
          <p className="text-sm text-muted-foreground">Tier {tier}</p>
        </div>
      </div>
      <dl className="flex flex-col gap-2 border-t border-border pt-4 text-sm">
        <div className="flex items-center justify-between gap-4">
          <dt className="text-muted-foreground">Account ID</dt>
          <dd className="flex items-center gap-1 text-foreground">
            <span className="tabular-nums">{accountId}</span>
            <CopyButton value={accountId} label="Copy account ID" className="size-8" />
          </dd>
        </div>
        <div className="flex justify-between gap-4">
          <dt className="text-muted-foreground">Member since</dt>
          <dd className="text-foreground">{monthYearFormatter.format(new Date(memberSince))}</dd>
        </div>
      </dl>
    </div>
  );
}
