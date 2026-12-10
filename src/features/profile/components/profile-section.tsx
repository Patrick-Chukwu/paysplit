"use client";

import { QueryState } from "@/components/ui/query-state";
import { Skeleton } from "@/components/ui/skeleton";
import { useProfile } from "../hooks";
import { PersonalDetailsForm } from "./personal-details-form";
import { ProfilePhoto } from "./profile-photo";
import { SettingsPanel } from "./settings-panel";

/** Settings: profile photo and personal details. */
export function ProfileSection() {
  const profile = useProfile();
  return (
    <QueryState
      query={profile}
      loading={
        <div className="flex flex-col gap-4">
          <Skeleton className="h-32 rounded-2xl" />
          <Skeleton className="h-72 rounded-2xl" />
        </div>
      }
      errorMessage="We could not load your profile."
    >
      {({ user, namesLocked }) => (
        <div className="flex flex-col gap-4">
          <SettingsPanel id="profile-photo-title" title="Profile photo">
            <ProfilePhoto user={user} />
          </SettingsPanel>
          <SettingsPanel id="personal-details-title" title="Personal details">
            <PersonalDetailsForm user={user} namesLocked={namesLocked} />
          </SettingsPanel>
        </div>
      )}
    </QueryState>
  );
}
