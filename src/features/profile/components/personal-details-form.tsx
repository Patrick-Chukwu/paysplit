"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { FormAlert } from "@/components/ui/form-alert";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { PendingButton } from "@/components/ui/pending-button";
import type { User } from "@/features/auth/types";
import { useCountries } from "@/features/kyc/hooks";
import { phoneExample, toNationalNumber } from "@/features/kyc/phone";
import { updatePersonalDetails } from "../api";
import { useProfileFormErrors, useRefreshProfile } from "../hooks";
import { personalDetailsFormSchema } from "../schemas";
import type { PersonalDetailsFormInput, PersonalDetailsFormOutput } from "../types";

const hintClass = "text-sm text-muted-foreground";

/** First and last name, email (read-only) and phone. Names lock once identity is verified, as the API enforces. */
export function PersonalDetailsForm({ user, namesLocked }: { user: User; namesLocked: boolean }) {
  const refresh = useRefreshProfile();
  const countries = useCountries();
  const countryCode = user.countryCode ?? "";
  const dialCode = countries.data?.find((country) => country.code === countryCode)?.dialCode;

  const form = useForm<PersonalDetailsFormInput, unknown, PersonalDetailsFormOutput>({
    resolver: zodResolver(personalDetailsFormSchema),
    defaultValues: {
      firstName: user.firstName,
      lastName: user.lastName,
      countryCode,
      phoneNumber: user.phoneNumber ? toNationalNumber(countryCode, user.phoneNumber) : "",
      hasSavedPhone: Boolean(user.phoneNumber),
    },
  });
  const { formError, alertRef, showError, clearFormError } = useProfileFormErrors(form, "personal-details");
  const mutation = useMutation({ mutationFn: updatePersonalDetails });
  const { errors } = form.formState;

  const onSubmit = form.handleSubmit(async (values) => {
    clearFormError();
    // Locked names are left out, so an unchanged name never trips NAME_LOCKED.
    const details = namesLocked ? { phoneNumber: values.phoneNumber } : values;
    try {
      await mutation.mutateAsync(details);
      await refresh();
      toast.success("Your details are saved.");
    } catch (error) {
      showError(error);
    }
  });

  const lockedHint = namesLocked ? <p className={hintClass}>Locked after identity verification. Contact support to change it.</p> : undefined;

  return (
    <form noValidate onSubmit={onSubmit} className="flex flex-col gap-4">
      {formError ? <FormAlert ref={alertRef}>{formError}</FormAlert> : null}
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField id="settings-first-name" label="First name" error={errors.firstName?.message} hint={lockedHint}>
          {(controlProps) => <Input {...controlProps} autoComplete="given-name" readOnly={namesLocked} {...form.register("firstName")} />}
        </FormField>
        <FormField id="settings-last-name" label="Last name" error={errors.lastName?.message} hint={lockedHint}>
          {(controlProps) => <Input {...controlProps} autoComplete="family-name" readOnly={namesLocked} {...form.register("lastName")} />}
        </FormField>
        <FormField id="settings-email" label="Email address" hint={<p className={hintClass}>Your sign-in email cannot be changed here.</p>}>
          {(controlProps) => <Input {...controlProps} type="email" value={user.email} readOnly />}
        </FormField>
        <FormField
          id="settings-phone"
          label="Phone number"
          error={errors.phoneNumber?.message}
          hint={
            countryCode ? undefined : (
              <p className={hintClass}>
                Include your country code, like +234 803 456 7890.{" "}
                <Link href="/onboarding" className="rounded-sm text-primary underline underline-offset-4 outline-none focus-visible:ring-3 focus-visible:ring-ring">
                  Choose your country
                </Link>{" "}
                to use your local format.
              </p>
            )
          }
        >
          {(controlProps) => (
            <div className="flex">
              {dialCode ? (
                <span className="flex h-12 items-center rounded-l-xl border border-r-0 border-input bg-muted px-4 text-base text-foreground">
                  <span className="sr-only">Country code </span>
                  {dialCode}
                </span>
              ) : null}
              <Input
                {...controlProps}
                type="tel"
                autoComplete={dialCode ? "tel-national" : "tel"}
                placeholder={phoneExample(countryCode)}
                className={dialCode ? "rounded-l-none" : undefined}
                {...form.register("phoneNumber")}
              />
            </div>
          )}
        </FormField>
      </div>
      <PendingButton type="submit" size="lg" className="self-start" pending={mutation.isPending} pendingLabel="Saving…">
        Save details
      </PendingButton>
    </form>
  );
}
