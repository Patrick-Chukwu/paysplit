import type { Metadata } from "next";
import { VerifyEmailStep } from "@/features/auth/components/flow-steps";

export const metadata: Metadata = { title: "Verify your email · PaySplit" };

export default function VerifyEmailPage() {
  return <VerifyEmailStep />;
}
