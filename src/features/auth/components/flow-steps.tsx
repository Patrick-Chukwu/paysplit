"use client";

import { useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Skeleton } from "@/components/ui/skeleton";
import { queryKeys } from "@/lib/query-keys";
import { requestPasswordReset, resendVerificationCode, resetPassword, setPassword, verifyEmail, verifyResetCode } from "../api";
import { clearPendingEmail, RESET_CODE_COOLDOWN_SECONDS, savePendingEmail, usePendingEmail, type PendingFlow } from "../pending-email";
import { getPostAuthPath } from "../redirect";
import { AuthHeading } from "./auth-heading";
import { authLinkClass } from "./auth-links";
import { NewPasswordForm } from "./new-password-form";
import { VerifyCodeForm } from "./verify-code-form";

/*
 * The later steps of sign-up and password reset. Each needs the email from the
 * first step, which is kept in sessionStorage, so each renders a placeholder
 * until storage is read and a way back when the user arrived without it.
 */

function StepLoading() {
  return (
    <div aria-hidden="true" className="flex flex-col items-center gap-3">
      <Skeleton className="h-8 w-48" />
      <Skeleton className="h-4 w-64" />
      <div className="mt-6 flex gap-3">
        {Array.from({ length: 6 }, (_, index) => (
          <Skeleton key={index} className="size-12 rounded-xl" />
        ))}
      </div>
      <Skeleton className="mt-8 h-14 w-full rounded-xl" />
    </div>
  );
}

function StartAgain({ flow }: { flow: PendingFlow }) {
  const href = flow === "sign-up" ? "/sign-up" : "/forgot-password";
  return (
    <div className="text-center">
      <AuthHeading title="Your session has ended" description="We could not find the email you started with. This happens if the page was opened in a new tab or the browser was restarted." />
      <Link href={href} className={authLinkClass}>
        {flow === "sign-up" ? "Start sign-up again" : "Start password reset again"}
      </Link>
    </div>
  );
}

function secondsUntil(timestamp: number): number {
  return Math.max(0, Math.ceil((timestamp - Date.now()) / 1000));
}

export function VerifyEmailStep() {
  const router = useRouter();
  const pending = usePendingEmail("sign-up");
  if (pending === undefined) return <StepLoading />;
  if (pending === null) return <StartAgain flow="sign-up" />;

  const { email } = pending;
  return (
    <>
      <AuthHeading title="Check your email" description={<>We sent a 6-digit code to <span className="font-medium text-foreground">{email}</span>.</>} />
      <VerifyCodeForm
        initialCooldownSeconds={secondsUntil(pending.resendAvailableAt)}
        onVerify={(code) => verifyEmail(email, code)}
        onResend={async () => {
          const result = await resendVerificationCode(email);
          savePendingEmail("sign-up", email, result.resendAvailableInSeconds);
          return result.resendAvailableInSeconds;
        }}
        onVerified={() => router.push("/sign-up/password")}
        verifyAction="verify-email"
        resendAction="resend-code"
        submitLabel="Verify email"
        pendingLabel="Verifying…"
      />
    </>
  );
}

export function CreatePasswordStep() {
  const router = useRouter();
  const queryClient = useQueryClient();
  return (
    <>
      <AuthHeading title="Create a password" description="Choose a password to finish setting up your account." />
      <NewPasswordForm
        onSubmit={(values) => setPassword(values)}
        onSuccess={(session) => {
          clearPendingEmail("sign-up");
          queryClient.setQueryData(queryKeys.auth.me(), session);
          router.replace(getPostAuthPath(session.onboarding));
        }}
        action="set-password"
        submitLabel="Create password"
        pendingLabel="Creating password…"
      />
    </>
  );
}

export function VerifyResetCodeStep() {
  const router = useRouter();
  const pending = usePendingEmail("reset");
  if (pending === undefined) return <StepLoading />;
  if (pending === null) return <StartAgain flow="reset" />;

  const { email } = pending;
  return (
    <>
      <AuthHeading title="Check your email" description={<>If an account uses <span className="font-medium text-foreground">{email}</span>, we sent it a 6-digit code.</>} />
      <VerifyCodeForm
        initialCooldownSeconds={secondsUntil(pending.resendAvailableAt)}
        onVerify={(code) => verifyResetCode(email, code)}
        onResend={async () => {
          await requestPasswordReset(email);
          savePendingEmail("reset", email, RESET_CODE_COOLDOWN_SECONDS);
          return RESET_CODE_COOLDOWN_SECONDS;
        }}
        onVerified={() => router.push("/forgot-password/reset")}
        verifyAction="verify-reset-code"
        resendAction="forgot-password"
        submitLabel="Verify code"
        pendingLabel="Verifying…"
      />
    </>
  );
}

export function ResetPasswordStep() {
  const router = useRouter();
  const pending = usePendingEmail("reset");
  if (pending === undefined) return <StepLoading />;
  if (pending === null) return <StartAgain flow="reset" />;

  return (
    <>
      <AuthHeading title="Reset password" description="Enter your new password." />
      <NewPasswordForm
        onSubmit={({ password }) => resetPassword(pending.email, password)}
        onSuccess={() => {
          clearPendingEmail("reset");
          toast.success("Your password has been reset. Log in with your new password.");
          router.replace("/sign-in");
        }}
        action="reset-password"
        submitLabel="Reset password"
        pendingLabel="Resetting password…"
      />
    </>
  );
}
