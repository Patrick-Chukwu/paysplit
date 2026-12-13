"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { FormAlert } from "@/components/ui/form-alert";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { PendingButton } from "@/components/ui/pending-button";
import { queryKeys } from "@/lib/query-keys";
import { login } from "../api";
import { useAuthFormErrors } from "../hooks";
import { getPostAuthPath } from "../redirect";
import { signInFormSchema } from "../schemas";
import type { SignInFormValues } from "../types";
import { AuthModalActions, AuthModalBody } from "./auth-modal";

/** Email and password, with "Remember for 30 days" sent to the API as rememberMe. */
export function SignInForm() {
  const router = useRouter();
  const next = useSearchParams().get("next");
  const queryClient = useQueryClient();
  const form = useForm<SignInFormValues>({
    resolver: zodResolver(signInFormSchema),
    defaultValues: { email: "", password: "", rememberMe: false },
  });
  const { formError, alertRef, showError, clearFormError } = useAuthFormErrors(form, "sign-in");
  const mutation = useMutation({ mutationFn: login });
  const { errors } = form.formState;

  const onSubmit = form.handleSubmit(async (values) => {
    clearFormError();
    try {
      const session = await mutation.mutateAsync(values);
      queryClient.setQueryData(queryKeys.auth.me(), session);
      router.replace(getPostAuthPath(session.onboarding, next));
    } catch (error) {
      showError(error);
    }
  });

  return (
    <form noValidate onSubmit={onSubmit}>
      <AuthModalBody>
        {formError ? <FormAlert ref={alertRef}>{formError}</FormAlert> : null}
        <FormField id="sign-in-email" label="Email" error={errors.email?.message}>
          {(controlProps) => (
            <Input {...controlProps} type="email" autoComplete="email" placeholder="Enter your email" {...form.register("email")} />
          )}
        </FormField>
        <FormField id="sign-in-password" label="Password" error={errors.password?.message}>
          {(controlProps) => <PasswordInput {...controlProps} autoComplete="current-password" placeholder="Enter your password" {...form.register("password")} />}
        </FormField>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <label htmlFor="sign-in-remember" className="flex min-h-6 items-center gap-2 text-sm font-medium text-label">
            <input
              id="sign-in-remember"
              type="checkbox"
              className="size-4 rounded border-input accent-primary"
              {...form.register("rememberMe")}
            />
            Remember for 30 days
          </label>
          <Link
            href="/forgot-password"
            className="flex min-h-6 items-center rounded-sm text-sm font-medium text-primary outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring"
          >
            Forgot password
          </Link>
        </div>
      </AuthModalBody>
      <AuthModalActions>
        <PendingButton type="submit" size="lg" className="w-full" pending={mutation.isPending} pendingLabel="Signing in…">
          Confirm
        </PendingButton>
      </AuthModalActions>
    </form>
  );
}
