import type { Metadata } from "next";
import { AuthHeading } from "@/features/auth/components/auth-heading";
import { AuthTopBar, BackLink } from "@/features/auth/components/auth-links";
import { ForgotPasswordForm } from "@/features/auth/components/forgot-password-form";

export const metadata: Metadata = { title: "Forgot password · PaySplit" };

export default function ForgotPasswordPage() {
  return (
    <>
      <AuthTopBar back={<BackLink href="/sign-in" label="Back to log in" />} />
      <AuthHeading title="Forgot password" description="Enter the email you registered with and we'll send you a code to reset your password." />
      <ForgotPasswordForm />
    </>
  );
}
