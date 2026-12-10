import type { Metadata } from "next";
import { ResetPasswordStep } from "@/features/auth/components/flow-steps";

export const metadata: Metadata = { title: "Reset password · PaySplit" };

export default function ResetPasswordPage() {
  return <ResetPasswordStep />;
}
