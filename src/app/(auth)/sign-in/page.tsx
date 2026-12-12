import type { Metadata } from "next";
import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { AuthHeading } from "@/features/auth/components/auth-heading";
import { AuthSwitchPrompt, AuthTopBar } from "@/features/auth/components/auth-links";
import { SignInForm } from "@/features/auth/components/sign-in-form";

export const metadata: Metadata = { title: "Log in · PaySplit" };

function SignInFormSkeleton() {
  return (
    <div aria-hidden="true" className="flex flex-col gap-5">
      <Skeleton className="h-[4.5rem] w-full" />
      <Skeleton className="h-[4.5rem] w-full" />
      <Skeleton className="h-6 w-full" />
      <Skeleton className="mt-3 h-14 w-full rounded-xl" />
    </div>
  );
}

export default function SignInPage() {
  return (
    <>
      <AuthTopBar prompt={<AuthSwitchPrompt question="Don't have an account?" href="/sign-up" linkText="Sign Up" />} />
      <AuthHeading title="Welcome back!" description="Enter your details, to log in to your account" />
      {/* The form reads ?next= from the URL, which is only known at request time. */}
      <Suspense fallback={<SignInFormSkeleton />}>
        <SignInForm />
      </Suspense>
    </>
  );
}
