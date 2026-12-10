import type { Metadata } from "next";
import { AuthTopBar, BackLink } from "@/features/auth/components/auth-links";
import { VerifyEmailStep } from "@/features/auth/components/flow-steps";

export const metadata: Metadata = { title: "Verify your email · PaySplit" };

export default function VerifyEmailPage() {
  return (
    <>
      <AuthTopBar back={<BackLink href="/sign-up" label="Back to create account" />} />
      <VerifyEmailStep />
    </>
  );
}
