import type { Metadata } from "next";
import Link from "next/link";
import { AuthModal } from "@/features/auth/components/auth-modal";
import { authLinkClass } from "@/features/auth/components/auth-modal-styles";
import { ForgotPasswordForm } from "@/features/auth/components/forgot-password-form";

export const metadata: Metadata = { title: "Forgot password · PaySplit" };

export default function ForgotPasswordPage() {
  return (
    <AuthModal
      title="Forgot password"
      description="Enter your registered email to reset your password"
      footer={
        <>
          Remember your password?{" "}
          <Link href="/sign-in" className={authLinkClass}>
            Sign in
          </Link>
        </>
      }
    >
      <ForgotPasswordForm />
    </AuthModal>
  );
}
