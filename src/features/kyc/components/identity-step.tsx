"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { CircleCheckIcon } from "lucide-react";
import { useState, type ReactNode } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { FormAlert } from "@/components/ui/form-alert";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { PendingButton } from "@/components/ui/pending-button";
import { QueryState } from "@/components/ui/query-state";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { Skeleton } from "@/components/ui/skeleton";
import { uploadInternationalIdentity, verifyNigeriaIdentity } from "../api";
import { useCountries, useKycFormErrors, useRefreshOnboarding } from "../hooks";
import { imageFileSchema, internationalIdentityFormSchema, nigeriaIdentityFormSchema } from "../schemas";
import type { Country, InternationalIdentityFormValues, KycStatusResponse, NigeriaIdentityFormValues } from "../types";
import { DocumentDropzone } from "./document-dropzone";

type Region = "nigeria" | "international";

const REGIONS: readonly { value: Region; label: string; detail: string }[] = [
  { value: "nigeria", label: "Nigeria Identity", detail: "BVN + NIN" },
  { value: "international", label: "International ID", detail: "Passport / Driver's License" },
];

const NIGERIA_METHODS = [
  { value: "bvn", label: "Bank Verification Number (BVN)" },
  { value: "nin", label: "National ID (NIN)" },
] as const;

const DOCUMENT_TYPES = [
  { value: "passport", label: "Passport" },
  { value: "drivers_license", label: "Driver's License" },
] as const;

const PRIVACY_NOTE =
  "Your identifier is strictly encrypted and transmitted via secure TLS to the approved verification provider. It is never logged in plaintext.";

const METHOD_HINTS: Record<NigeriaIdentityFormValues["method"], string> = {
  bvn: `Dial *565*0# on your registered mobile number to check BVN. ${PRIVACY_NOTE}`,
  nin: `Find your NIN on your NIN slip or in the NIMC app. ${PRIVACY_NOTE}`,
};

type StepDoneProps = { onDone: () => void };

function SubmitRow({ children }: { children: ReactNode }) {
  return <div className="mt-auto pt-10">{children}</div>;
}

function NigeriaIdentityForm({ methods, onDone }: StepDoneProps & { methods: string[] }) {
  const refresh = useRefreshOnboarding();
  const form = useForm<NigeriaIdentityFormValues>({
    resolver: zodResolver(nigeriaIdentityFormSchema),
    defaultValues: { method: methods.includes("bvn") || methods.length === 0 ? "bvn" : "nin", idNumber: "" },
  });
  const { formError, alertRef, showError, clearFormError } = useKycFormErrors(form, "identity-nigeria");
  const mutation = useMutation({ mutationFn: verifyNigeriaIdentity });
  const method = useWatch({ control: form.control, name: "method" });
  const { errors } = form.formState;
  const options = NIGERIA_METHODS.filter((option) => methods.length === 0 || methods.includes(option.value));
  const methodName = method === "nin" ? "NIN" : "BVN";

  const onSubmit = form.handleSubmit(async (values) => {
    clearFormError();
    try {
      await mutation.mutateAsync(values);
      await refresh();
      onDone();
    } catch (error) {
      showError(error);
    }
  });

  return (
    <form noValidate onSubmit={onSubmit} className="flex flex-1 flex-col gap-4">
      {formError ? <FormAlert ref={alertRef}>{formError}</FormAlert> : null}
      <Controller
        control={form.control}
        name="method"
        render={({ field }) => (
          <SegmentedControl
            legend="Select Identity Verification Method"
            required
            options={options}
            value={field.value}
            onValueChange={field.onChange}
            ref={field.ref}
          />
        )}
      />
      <FormField
        id="kyc-id-number"
        label={`Your ${methodName}`}
        error={errors.idNumber?.message}
        hint={<p className="text-sm text-slate-600">{METHOD_HINTS[method]}</p>}
      >
        {(controlProps) => (
          <Input {...controlProps} inputMode="numeric" autoComplete="off" maxLength={11} placeholder="e.g. 22234918239" {...form.register("idNumber")} />
        )}
      </FormField>
      <SubmitRow>
        <PendingButton type="submit" size="lg" className="w-full" pending={mutation.isPending} pendingLabel="Verifying…">
          Verify {methodName}
        </PendingButton>
      </SubmitRow>
    </form>
  );
}

function InternationalIdentityForm({ onDone }: StepDoneProps) {
  const refresh = useRefreshOnboarding();
  const form = useForm<InternationalIdentityFormValues>({
    resolver: zodResolver(internationalIdentityFormSchema),
    defaultValues: { documentType: "passport" },
  });
  const { formError, alertRef, showError, clearFormError } = useKycFormErrors(form, "identity-international");
  const mutation = useMutation({ mutationFn: uploadInternationalIdentity });
  const documentType = useWatch({ control: form.control, name: "documentType" });
  const { errors } = form.formState;

  /** Checks type and size as soon as a file is picked, so a wrong file never waits for the upload to fail. */
  function pickFile(name: "front" | "back", file: File | undefined, onChange: (file: File | undefined) => void) {
    if (!file) return;
    const result = imageFileSchema.safeParse(file);
    if (!result.success) {
      form.setError(name, { message: result.error.issues[0]?.message ?? "Upload a PNG or JPG image." });
      return;
    }
    form.clearErrors(name);
    onChange(file);
  }

  const onSubmit = form.handleSubmit(async (values) => {
    clearFormError();
    try {
      // A passport has no back, so a back picked before switching type is not sent.
      await mutation.mutateAsync(values.documentType === "passport" ? { ...values, back: undefined } : values);
      await refresh();
      onDone();
    } catch (error) {
      showError(error);
    }
  });

  return (
    <form noValidate onSubmit={onSubmit} className="flex flex-1 flex-col gap-4">
      {formError ? <FormAlert ref={alertRef}>{formError}</FormAlert> : null}
      <Controller
        control={form.control}
        name="documentType"
        render={({ field }) => (
          <SegmentedControl
            legend="Select Identity Verification Method"
            required
            options={DOCUMENT_TYPES}
            value={field.value}
            onValueChange={field.onChange}
            ref={field.ref}
          />
        )}
      />
      <Controller
        control={form.control}
        name="front"
        render={({ field }) => (
          <DocumentDropzone
            id="kyc-document-front"
            srLabel={documentType === "passport" ? "Passport photo page" : "Front of the licence"}
            caption={documentType === "drivers_license" ? "Front of the licence" : undefined}
            file={field.value}
            error={errors.front?.message}
            onFile={(file) => pickFile("front", file, field.onChange)}
          />
        )}
      />
      {documentType === "drivers_license" ? (
        <Controller
          control={form.control}
          name="back"
          render={({ field }) => (
            <DocumentDropzone
              id="kyc-document-back"
              caption="Back of the licence (optional)"
              file={field.value}
              error={errors.back?.message}
              onFile={(file) => pickFile("back", file, field.onChange)}
            />
          )}
        />
      ) : null}
      <SubmitRow>
        <PendingButton type="submit" size="lg" className="w-full" pending={mutation.isPending} pendingLabel="Uploading…">
          Submit for verification
        </PendingButton>
      </SubmitRow>
    </form>
  );
}

/** The region cards: a radio group whose options are drawn as bordered cards. */
function RegionChoice({ value, onChange }: { value: Region; onChange: (region: Region) => void }) {
  return (
    <RadioGroup
      aria-label="Verification region"
      value={value}
      onValueChange={(next) => onChange(next as Region)}
      className="grid gap-3 sm:grid-cols-2"
    >
      {REGIONS.map((region) => (
        <label
          key={region.value}
          htmlFor={`kyc-region-${region.value}`}
          className="flex min-h-16 cursor-pointer items-start justify-between gap-3 rounded-xl border border-slate-200 bg-card px-3 py-2.5 has-[[data-state=checked]]:border-black"
        >
          <span className="flex flex-col gap-0.5">
            <span className="text-sm text-foreground">{region.label}</span>
            <span className="text-sm text-slate-600">{region.detail}</span>
          </span>
          <RadioGroupItem
            id={`kyc-region-${region.value}`}
            value={region.value}
            className="mt-0.5 size-6 border-slate-300 data-checked:border-2 data-checked:border-black data-checked:bg-card [&_[data-slot=radio-group-indicator]>span]:size-3 [&_[data-slot=radio-group-indicator]>span]:bg-black"
          />
        </label>
      ))}
    </RadioGroup>
  );
}

/** What a completed identity step shows when the user comes back to it: the result, never the form again. */
function IdentityDone({ identity, onContinue }: { identity: KycStatusResponse["steps"]["identity"]; onContinue: () => void }) {
  const method = identity.method?.toUpperCase();
  return (
    <div className="flex flex-1 flex-col gap-4">
      <p className="flex items-start gap-3 rounded-xl border border-slate-200 p-4 text-base text-foreground">
        <CircleCheckIcon aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-green-500" />
        <span>
          Your identity is verified
          {method && identity.maskedIdNumber ? ` with ${method} ${identity.maskedIdNumber}` : ""}. You do not need to do this step again.
        </span>
      </p>
      <SubmitRow>
        <Button size="lg" className="w-full" onClick={onContinue}>
          Continue
        </Button>
      </SubmitRow>
    </div>
  );
}

type IdentityStepProps = StepDoneProps & {
  kyc: KycStatusResponse;
  /** True when the user went back to a step already verified. */
  completed: boolean;
};

/**
 * Step 2: BVN or NIN for Nigeria, a passport or driver's licence elsewhere.
 * The region follows the profile's country but the user may change it.
 */
export function IdentityStep({ kyc, completed, onDone }: IdentityStepProps) {
  const countries = useCountries();
  const identity = kyc.steps.identity;
  if (completed) {
    return <IdentityDone identity={identity} onContinue={onDone} />;
  }
  return (
    <div className="flex flex-1 flex-col gap-6">
      {identity.attemptsRemaining !== null && identity.attemptsRemaining <= 2 ? (
        <p className="rounded-xl border border-warning/40 bg-warning/10 p-3 text-sm text-foreground">
          {identity.attemptsRemaining === 1 ? "You have 1 attempt left." : `You have ${identity.attemptsRemaining} attempts left.`}
        </p>
      ) : null}
      <QueryState
        query={countries}
        loading={
          <div className="flex flex-col gap-6">
            <div className="grid gap-3 sm:grid-cols-2">
              <Skeleton className="h-16 rounded-xl" />
              <Skeleton className="h-16 rounded-xl" />
            </div>
            <Skeleton className="h-40 w-full" />
          </div>
        }
        errorMessage="We could not load the verification options."
      >
        {(data) => <IdentityForms countryCode={kyc.steps.profile.countryCode} countries={data} onDone={onDone} />}
      </QueryState>
    </div>
  );
}

function IdentityForms({
  countryCode,
  countries,
  onDone,
}: StepDoneProps & { countryCode: string | null; countries: Country[] }) {
  const country = countries.find((c) => c.code === countryCode);
  const [region, setRegion] = useState<Region>(country?.region === "nigeria" ? "nigeria" : "international");
  const nigeria = countries.find((c) => c.region === "nigeria");
  return (
    <div className="flex flex-1 flex-col gap-6">
      <RegionChoice value={region} onChange={setRegion} />
      {region === "nigeria" ? (
        <NigeriaIdentityForm methods={nigeria?.methods ?? []} onDone={onDone} />
      ) : (
        <InternationalIdentityForm onDone={onDone} />
      )}
    </div>
  );
}
