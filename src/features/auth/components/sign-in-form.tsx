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
import { authLinkClass } from "./auth-links";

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
    <form noValidate onSubmit={onSubmit} className="flex flex-col gap-5">
      {formError ? <FormAlert ref={alertRef}>{formError}</FormAlert> : null}
      <FormField id="sign-in-email" label="Email" error={errors.email?.message}>
        {(controlProps) => (
          <Input {...controlProps} type="email" autoComplete="email" placeholder="Enter your email" {...form.register("email")} />
        )}
      </FormField>
      <FormField id="sign-in-password" label="Password" error={errors.password?.message}>
        {(controlProps) => <PasswordInput {...controlProps} autoComplete="current-password" {...form.register("password")} />}
      </FormField>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <label htmlFor="sign-in-remember" className="flex min-h-6 items-center gap-2 text-sm text-foreground">
          <input
            id="sign-in-remember"
            type="checkbox"
            className="size-4 rounded border-input accent-primary"
            {...form.register("rememberMe")}
          />
          Remember me for 30 days
        </label>
        <Link href="/forgot-password" className={`${authLinkClass} text-sm`}>
          Forgot password
        </Link>
      </div>
      <PendingButton type="submit" size="lg" className="mt-3 w-full" pending={mutation.isPending} pendingLabel="Logging in…">
        Log in
      </PendingButton>
    </form>
  );
}
