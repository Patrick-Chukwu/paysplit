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
import { AuthModal, AuthModalBody } from "./auth-modal";
import { authLinkClass } from "./auth-modal-styles";
import { NewPasswordForm } from "./new-password-form";
import { VerifyCodeForm } from "./verify-code-form";

/*
 * The later steps of sign-up and password reset. Each needs the email from the
 * first step, which is kept in sessionStorage, so each renders a placeholder
 * until storage is read and a way back when the user arrived without it.
 */

const CHECK_EMAIL_TITLE = "Please check your email";

function CodeStepLoading() {
  return (
    <AuthModal title={CHECK_EMAIL_TITLE}>
      <AuthModalBody className="items-center gap-5 pt-2">
        <Skeleton aria-hidden="true" className="h-4 w-64" />
        <div aria-hidden="true" className="flex w-full justify-center gap-2.5">
          {Array.from({ length: 6 }, (_, index) => (
            <Skeleton key={index} className="aspect-square max-w-15 flex-1 rounded-control" />
          ))}
        </div>
        <Skeleton className="h-control w-full rounded-control" />
      </AuthModalBody>
    </AuthModal>
  );
}

function StartAgain({ flow }: { flow: PendingFlow }) {
  const href = flow === "sign-up" ? "/sign-up" : "/forgot-password";
  return (
    <AuthModal
      title="Your session has ended"
      description="We could not find the email you started with. This happens if the page was opened in a new tab or the browser was restarted."
      footer={
        <Link href={href} className={authLinkClass}>
          {flow === "sign-up" ? "Start sign-up again" : "Start password reset again"}
        </Link>
      }
    />
  );
}

function secondsUntil(timestamp: number): number {
  return Math.max(0, Math.ceil((timestamp - Date.now()) / 1000));
}

function sentCodeTo(email: string) {
  return (
    <>
      We&apos;ve sent a code to <span className="font-medium">{email}</span>
    </>
  );
}

export function VerifyEmailStep() {
  const router = useRouter();
  const pending = usePendingEmail("sign-up");
  if (pending === undefined) return <CodeStepLoading />;
  if (pending === null) return <StartAgain flow="sign-up" />;

  const { email } = pending;
  return (
    <AuthModal title={CHECK_EMAIL_TITLE} description={sentCodeTo(email)}>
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
    </AuthModal>
  );
}

/** Not in the design: the API needs a password after the email is verified, so this step sits between the code and the welcome. */
export function CreatePasswordStep() {
  const router = useRouter();
  const queryClient = useQueryClient();
  return (
    <AuthModal title="Create a password" description="Choose a password to finish setting up your account.">
      <NewPasswordForm
        onSubmit={(values) => setPassword(values)}
        onSuccess={(session) => {
          clearPendingEmail("sign-up");
          queryClient.setQueryData(queryKeys.auth.me(), session);
          router.replace(getPostAuthPath(session.onboarding));
        }}
        action="set-password"
        submitLabel="Confirm"
        pendingLabel="Creating password…"
      />
    </AuthModal>
  );
}

export function VerifyResetCodeStep() {
  const router = useRouter();
  const pending = usePendingEmail("reset");
  if (pending === undefined) return <CodeStepLoading />;
  if (pending === null) return <StartAgain flow="reset" />;

  const { email } = pending;
  return (
    <AuthModal title={CHECK_EMAIL_TITLE} description={sentCodeTo(email)}>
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
    </AuthModal>
  );
}

export function ResetPasswordStep() {
  const router = useRouter();
  const pending = usePendingEmail("reset");
  if (pending === undefined) {
    return (
      <AuthModal title="Reset password">
        <AuthModalBody>
          <Skeleton aria-hidden="true" className="h-control w-full rounded-control" />
        </AuthModalBody>
      </AuthModal>
    );
  }
  if (pending === null) return <StartAgain flow="reset" />;

  return (
    <AuthModal title="Reset password" description="Enter your new password.">
      <NewPasswordForm
        onSubmit={({ password }) => resetPassword(pending.email, password)}
        onSuccess={() => {
          clearPendingEmail("reset");
          toast.success("Your password has been reset. Sign in with your new password.");
          router.replace("/sign-in");
        }}
        action="reset-password"
        submitLabel="Reset password"
        pendingLabel="Resetting password…"
      />
    </AuthModal>
  );
}
