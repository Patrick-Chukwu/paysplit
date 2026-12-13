import type { Metadata } from "next";
import { VerifyResetCodeStep } from "@/features/auth/components/flow-steps";

export const metadata: Metadata = { title: "Verify reset code · PaySplit" };

export default function VerifyResetCodePage() {
  return <VerifyResetCodeStep />;
}
