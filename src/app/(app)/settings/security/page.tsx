import type { Metadata } from "next";
import { SecuritySection } from "@/features/profile/components/security-section";

export const metadata: Metadata = { title: "Security · PaySplit" };

export default function SecuritySettingsPage() {
  return <SecuritySection />;
}
