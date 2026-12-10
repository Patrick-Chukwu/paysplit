"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { FormAlert } from "@/components/ui/form-alert";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { PendingButton } from "@/components/ui/pending-button";
import { signup } from "../api";
import { useAuthFormErrors } from "../hooks";
import { savePendingEmail } from "../pending-email";
import { signUpFormSchema } from "../schemas";
import type { SignUpFormValues } from "../types";

/** Step one of sign-up: name and email. A code is then sent to the email. */
export function SignUpForm() {
  const router = useRouter();
  const form = useForm<SignUpFormValues>({
    resolver: zodResolver(signUpFormSchema),
    defaultValues: { firstName: "", lastName: "", email: "" },
  });
  const { formError, alertRef, showError, clearFormError } = useAuthFormErrors(form, "sign-up");
  const mutation = useMutation({ mutationFn: signup });
  const { errors } = form.formState;

  const onSubmit = form.handleSubmit(async (values) => {
    clearFormError();
    try {
      const result = await mutation.mutateAsync(values);
      savePendingEmail("sign-up", result.email, result.resendAvailableInSeconds);
      router.push("/sign-up/verify");
    } catch (error) {
      showError(error);
    }
  });

  return (
    <form noValidate onSubmit={onSubmit} className="flex flex-col gap-5">
      {formError ? <FormAlert ref={alertRef}>{formError}</FormAlert> : null}
      <FormField id="sign-up-first-name" label="First name" error={errors.firstName?.message}>
        {(controlProps) => (
          <Input {...controlProps} autoComplete="given-name" placeholder="e.g. John" {...form.register("firstName")} />
        )}
      </FormField>
      <FormField id="sign-up-last-name" label="Last name" error={errors.lastName?.message}>
        {(controlProps) => (
          <Input {...controlProps} autoComplete="family-name" placeholder="e.g. Doe" {...form.register("lastName")} />
        )}
      </FormField>
      <FormField id="sign-up-email" label="Email address" error={errors.email?.message}>
        {(controlProps) => (
          <Input
            {...controlProps}
            type="email"
            autoComplete="email"
            placeholder="e.g. john@gmail.com"
            {...form.register("email")}
          />
        )}
      </FormField>
      <PendingButton type="submit" size="lg" className="mt-3 w-full" pending={mutation.isPending} pendingLabel="Creating account…">
        Sign up
      </PendingButton>
    </form>
  );
}
