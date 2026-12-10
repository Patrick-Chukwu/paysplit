"use client";

import { QueryState } from "@/components/ui/query-state";
import { Skeleton } from "@/components/ui/skeleton";
import { useProfile } from "../hooks";
import { ChangePasswordForm } from "./change-password-form";
import { SettingsPanel } from "./settings-panel";

/** Settings: change password. */
export function SecuritySection() {
  const profile = useProfile();
  return (
    <SettingsPanel id="security-title" title="Security">
      <QueryState query={profile} loading={<Skeleton className="h-80 w-full" />} errorMessage="We could not load your account.">
        {({ security }) => <ChangePasswordForm passwordLastUpdated={security.passwordLastUpdated} />}
      </QueryState>
    </SettingsPanel>
  );
}
