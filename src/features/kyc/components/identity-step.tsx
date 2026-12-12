"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { Controller, useForm, useWatch, type Control, type FieldPath, type FieldValues } from "react-hook-form";
import { FormAlert } from "@/components/ui/form-alert";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { PendingButton } from "@/components/ui/pending-button";
import { QueryState } from "@/components/ui/query-state";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Skeleton } from "@/components/ui/skeleton";
import { uploadInternationalIdentity, verifyNigeriaIdentity } from "../api";
import { useCountries, useKycFormErrors, useRefreshOnboarding } from "../hooks";
import { internationalIdentityFormSchema, nigeriaIdentityFormSchema } from "../schemas";
import type { InternationalIdentityFormValues, KycStatusResponse, NigeriaIdentityFormValues } from "../types";
import { StepFrame } from "./step-frame";

type ChoiceOption = { value: string; label: string; description?: string };

/** A labelled radio group in a fieldset, with its error linked for screen readers. */
function ChoiceField<TValues extends FieldValues>({
  control,
  name,
  legend,
  options,
  error,
}: {
  control: Control<TValues>;
  name: FieldPath<TValues>;
  legend: string;
  options: ChoiceOption[];
  error?: string;
}) {
  const errorId = `${name}-error`;
  return (
    <fieldset className="flex flex-col gap-3" aria-describedby={error ? errorId : undefined}>
      <legend className="mb-3 text-sm font-medium text-foreground">{legend}</legend>
      <Controller
        control={control}
        name={name}
        render={({ field }) => (
          <RadioGroup value={field.value} onValueChange={field.onChange} className="grid gap-3 sm:grid-cols-2" aria-invalid={Boolean(error)}>
            {options.map((option, index) => (
              <label
                key={option.value}
                htmlFor={`${name}-${option.value}`}
                className="flex min-h-14 cursor-pointer items-center gap-3 rounded-xl border border-input bg-card px-4 py-3 has-[[data-state=checked]]:border-foreground"
              >
                <RadioGroupItem id={`${name}-${option.value}`} value={option.value} ref={index === 0 ? field.ref : undefined} />
                <span className="flex flex-col">
                  <span className="text-sm font-medium text-foreground">{option.label}</span>
                  {option.description ? <span className="text-sm text-muted-foreground">{option.description}</span> : null}
                </span>
              </label>
            ))}
          </RadioGroup>
        )}
      />
      {error ? (
        <p id={errorId} className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
    </fieldset>
  );
}

const METHOD_HINTS: Record<NigeriaIdentityFormValues["method"], string> = {
  bvn: "Dial *565*0# on your registered mobile number to get your BVN. It is encrypted and sent only to the verification provider.",
  nin: "Your NIN is on your NIN slip or the NIMC app. It is encrypted and sent only to the verification provider.",
};

function NigeriaIdentityForm({ methods }: { methods: string[] }) {
  const refresh = useRefreshOnboarding();
  const form = useForm<NigeriaIdentityFormValues>({
    resolver: zodResolver(nigeriaIdentityFormSchema),
    defaultValues: { method: "bvn", idNumber: "" },
  });
  const { formError, alertRef, showError, clearFormError } = useKycFormErrors(form, "identity-nigeria");
  const mutation = useMutation({ mutationFn: verifyNigeriaIdentity });
  const method = useWatch({ control: form.control, name: "method" });
  const { errors } = form.formState;
  const options: ChoiceOption[] = [
    { value: "bvn", label: "Bank Verification Number (BVN)" },
    { value: "nin", label: "National ID (NIN)" },
  ].filter((option) => methods.includes(option.value));

  const onSubmit = form.handleSubmit(async (values) => {
    clearFormError();
    try {
      await mutation.mutateAsync(values);
      await refresh();
    } catch (error) {
      showError(error);
    }
  });

  return (
    <form noValidate onSubmit={onSubmit} className="flex flex-col gap-6">
      {formError ? <FormAlert ref={alertRef}>{formError}</FormAlert> : null}
      <ChoiceField control={form.control} name="method" legend="Select Identity Verification Method" options={options} error={errors.method?.message} />
      <FormField
        id="kyc-id-number"
        label={method === "nin" ? "NIN" : "BVN"}
        error={errors.idNumber?.message}
        hint={<p className="text-sm text-muted-foreground">{METHOD_HINTS[method]}</p>}
      >
        {(controlProps) => (
          <Input {...controlProps} inputMode="numeric" autoComplete="off" maxLength={11} placeholder="e.g. 22234918239" {...form.register("idNumber")} />
        )}
      </FormField>
      <PendingButton type="submit" size="lg" className="mt-4 w-full" pending={mutation.isPending} pendingLabel="Verifying…">
        Verify {method === "nin" ? "NIN" : "BVN"}
      </PendingButton>
    </form>
  );
}

function FileField({
  id,
  label,
  hint,
  error,
  onChange,
}: {
  id: string;
  label: string;
  hint: string;
  error?: string;
  onChange: (file: File | undefined) => void;
}) {
  return (
    <FormField id={id} label={label} error={error} hint={<p className="text-sm text-muted-foreground">{hint}</p>}>
      {(controlProps) => (
        <Input
          {...controlProps}
          type="file"
          accept="image/png,image/jpeg"
          className="h-auto py-3"
          onChange={(event) => onChange(event.target.files?.[0])}
        />
      )}
    </FormField>
  );
}

function InternationalIdentityForm() {
  const refresh = useRefreshOnboarding();
  const form = useForm<InternationalIdentityFormValues>({
    resolver: zodResolver(internationalIdentityFormSchema),
    defaultValues: { documentType: "passport" },
  });
  const { formError, alertRef, showError, clearFormError } = useKycFormErrors(form, "identity-international");
  const mutation = useMutation({ mutationFn: uploadInternationalIdentity });
  const { errors } = form.formState;

  const onSubmit = form.handleSubmit(async (values) => {
    clearFormError();
    try {
      await mutation.mutateAsync(values);
      await refresh();
    } catch (error) {
      showError(error);
    }
  });

  return (
    <form noValidate onSubmit={onSubmit} className="flex flex-col gap-6">
      {formError ? <FormAlert ref={alertRef}>{formError}</FormAlert> : null}
      <ChoiceField
        control={form.control}
        name="documentType"
        legend="Document type"
        options={[
          { value: "passport", label: "Passport" },
          { value: "drivers_license", label: "Driver's License" },
        ]}
        error={errors.documentType?.message}
      />
      <Controller
        control={form.control}
        name="front"
        render={({ field }) => (
          <FileField
            id="kyc-document-front"
            label="Front of the document"
            hint="PNG or JPG, up to 2MB. Make sure every corner is in the photo."
            error={errors.front?.message}
            onChange={field.onChange}
          />
        )}
      />
      <Controller
        control={form.control}
        name="back"
        render={({ field }) => (
          <FileField
            id="kyc-document-back"
            label="Back of the document (if it has one)"
            hint="Optional. PNG or JPG, up to 2MB."
            error={errors.back?.message}
            onChange={field.onChange}
          />
        )}
      />
      <PendingButton type="submit" size="lg" className="mt-4 w-full" pending={mutation.isPending} pendingLabel="Uploading…">
        Submit for verification
      </PendingButton>
    </form>
  );
}

/** Step 2: BVN or NIN for Nigeria, a passport or driver's licence elsewhere. */
export function IdentityStep({ kyc }: { kyc: KycStatusResponse }) {
  const countries = useCountries();
  const identity = kyc.steps.identity;
  return (
    <StepFrame title="Select Verification Region" description="Provide government identification credentials corresponding to your country.">
      {identity.attemptsRemaining !== null && identity.attemptsRemaining <= 2 ? (
        <p className="rounded-xl border border-warning/40 bg-warning/10 p-3 text-sm text-foreground">
          {identity.attemptsRemaining === 1 ? "You have 1 attempt left." : `You have ${identity.attemptsRemaining} attempts left.`}
        </p>
      ) : null}
      <QueryState
        query={countries}
        loading={<Skeleton className="h-64 w-full" />}
        errorMessage="We could not load the verification options."
      >
        {(data) => {
          const country = data.find((c) => c.code === kyc.steps.profile.countryCode);
          return country?.region === "nigeria" ? <NigeriaIdentityForm methods={country.methods} /> : <InternationalIdentityForm />;
        }}
      </QueryState>
    </StepFrame>
  );
}
