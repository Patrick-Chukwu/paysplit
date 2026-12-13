import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { AuthModal, AuthModalActions, AuthModalBody } from "@/features/auth/components/auth-modal";
import { authLinkClass } from "@/features/auth/components/auth-modal-styles";
import { SignInForm } from "@/features/auth/components/sign-in-form";

export const metadata: Metadata = { title: "Sign in · PaySplit" };

function SignInFormSkeleton() {
  return (
    <div aria-hidden="true">
      <AuthModalBody>
        <Skeleton className="h-[5.25rem] w-full" />
        <Skeleton className="h-[5.25rem] w-full" />
        <Skeleton className="mt-1 h-6 w-full" />
      </AuthModalBody>
      <AuthModalActions>
        <Skeleton className="h-control w-full rounded-control" />
      </AuthModalActions>
    </div>
  );
}

export default function SignInPage() {
  return (
    <AuthModal
      title="Welcome back!"
      description="Please enter your details, to log in to your account"
      footer={
        <>
          Don&apos;t have an account?{" "}
          <Link href="/sign-up" className={authLinkClass}>
            Create One
          </Link>
        </>
      }
    >
      {/* The form reads ?next= from the URL, which is only known at request time. */}
      <Suspense fallback={<SignInFormSkeleton />}>
        <SignInForm />
      </Suspense>
    </AuthModal>
  );
}
