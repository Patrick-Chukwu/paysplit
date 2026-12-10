import type { Metadata } from "next";
import { NotificationPreferencesSection } from "@/features/profile/components/notification-preferences";

export const metadata: Metadata = { title: "Notification preferences · PaySplit" };

export default function NotificationSettingsPage() {
  return <NotificationPreferencesSection />;
}
