import type { Metadata } from "next";
import Link from "next/link";
import { AuthModal } from "@/features/auth/components/auth-modal";
import { authLinkClass } from "@/features/auth/components/auth-modal-styles";
import { SignUpForm } from "@/features/auth/components/sign-up-form";

export const metadata: Metadata = { title: "Create account · PaySplit" };

export default function SignUpPage() {
  return (
    <AuthModal
      title="Create an account"
      description="Enter your email to create account"
      footer={
        <>
          Already have an account?{" "}
          <Link href="/sign-in" className={authLinkClass}>
            Sign in
          </Link>
        </>
      }
    >
      <SignUpForm />
    </AuthModal>
  );
}
