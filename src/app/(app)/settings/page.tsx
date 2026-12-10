import type { Metadata } from "next";
import { ProfileSection } from "@/features/profile/components/profile-section";

export const metadata: Metadata = { title: "Profile & Settings · PaySplit" };

/** On wide screens this shows profile details beside the menu; on small screens the layout shows only the menu. */
export default function SettingsPage() {
  return <ProfileSection />;
}
