import type { Metadata } from "next";
import { SalaryAccountSection } from "@/features/profile/components/salary-account-section";

export const metadata: Metadata = { title: "Salary account · PaySplit" };

export default function SalaryAccountSettingsPage() {
  return <SalaryAccountSection />;
}
