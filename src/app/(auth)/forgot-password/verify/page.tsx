import type { Metadata } from "next";
import { AuthTopBar, BackLink } from "@/features/auth/components/auth-links";
import { VerifyResetCodeStep } from "@/features/auth/components/flow-steps";

export const metadata: Metadata = { title: "Verify reset code · PaySplit" };

export default function VerifyResetCodePage() {
  return (
    <>
      <AuthTopBar back={<BackLink href="/forgot-password" label="Back to forgot password" />} />
      <VerifyResetCodeStep />
    </>
  );
}
