import type { Metadata } from "next";
import { ProfileSection } from "@/features/profile/components/profile-section";

export const metadata: Metadata = { title: "Profile details · PaySplit" };

export default function ProfileSettingsPage() {
  return <ProfileSection />;
}
