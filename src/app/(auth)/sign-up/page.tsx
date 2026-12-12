import type { Metadata } from "next";
import { AuthHeading } from "@/features/auth/components/auth-heading";
import { AuthSwitchPrompt, AuthTopBar } from "@/features/auth/components/auth-links";
import { SignUpForm } from "@/features/auth/components/sign-up-form";

export const metadata: Metadata = { title: "Create account · PaySplit" };

export default function SignUpPage() {
  return (
    <>
      <AuthTopBar prompt={<AuthSwitchPrompt question="Already have an account?" href="/sign-in" linkText="Login" />} />
      <AuthHeading size="large" title="Create Account" description="Enter your details, to create your account" />
      <SignUpForm />
    </>
  );
}
