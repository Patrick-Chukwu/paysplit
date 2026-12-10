import { z } from "zod";

/*
 * Shapes taken from sandbox responses to /auth/signup, /auth/email/verify,
 * /auth/password/set, /auth/login and /auth/me. Status fields such as
 * kycStatus and nextStep are plain strings because only one value of each has
 * been seen so far.
 */

/**
 * The user as the browser sees it. Parsing strips every other field the API
 * sends, such as roleId, role, deletedAt and deactivatedAt, so internal fields
 * never leave the server.
 */
export const userSchema = z.object({
  id: z.string(),
  email: z.string(),
  firstName: z.string(),
  lastName: z.string(),
  phoneNumber: z.string().nullable(),
  countryCode: z.string().nullable(),
  currencyCode: z.string().nullable(),
  profileImageUrl: z.string().nullable(),
  isEmailVerified: z.boolean(),
  passwordSetAt: z.string().nullable(),
  kycStatus: z.string(),
  createdAt: z.string(),
});

export const onboardingSchema = z.object({
  emailVerified: z.boolean(),
  passwordSet: z.boolean(),
  profileCompleted: z.boolean(),
  kycStatus: z.string(),
  kyc: z.object({
    identityStatus: z.string(),
    livenessStatus: z.string(),
  }),
  setupChecklist: z.object({
    salaryDateSet: z.boolean(),
    hasWallet: z.boolean(),
    hasBeneficiary: z.boolean(),
    hasSplitRule: z.boolean(),
    completed: z.boolean(),
  }),
  progress: z.object({
    signupCompleted: z.boolean(),
    kycCompleted: z.boolean(),
    setupCompleted: z.boolean(),
    percent: z.number(),
  }),
  nextStep: z.string(),
});

/** What the browser receives after signing in, and what /auth/me returns. */
export const sessionSchema = z.object({
  user: userSchema,
  onboarding: onboardingSchema,
});

/** The body of /auth/login and /auth/password/set. Server only: it contains the token. */
export const authTokenResponseSchema = sessionSchema.extend({
  accessToken: z.string().min(1),
  tokenType: z.string(),
  expiresIn: z.number().int().positive(),
});

/** The body of /auth/email/verify. Server only: it contains the setup token. */
export const verifyEmailResponseSchema = z.object({
  message: z.string(),
  setupToken: z.string().min(1),
  setupTokenExpiresIn: z.number().int().positive(),
  user: userSchema,
});

/** What /api/auth/verify-email returns to the browser once the setup token is stored. */
export const verifyEmailResultSchema = verifyEmailResponseSchema.pick({ message: true, user: true });

export const signupResponseSchema = z.object({
  message: z.string(),
  email: z.string(),
  resendAvailableInSeconds: z.number().int().nonnegative(),
});

/** /auth/email/resend returns the same shape as signup, including the next cooldown. */
export const resendCodeResponseSchema = signupResponseSchema;

/** /auth/password/forgot returns only a message, with no cooldown. */
export const forgotPasswordResponseSchema = z.object({ message: z.string() });

/*
 * Form schemas. Messages here are shown to the user, so they are written for
 * people rather than copied from the API.
 */

// The API's own list of special characters, from its validation message.
const PASSWORD_SPECIAL_CHARACTERS = "@$!%*?&_#^()-+=";

export type PasswordRule = { id: string; label: string; test: (value: string) => boolean };

/** The API's password rules, shown before and while the user types. */
export const PASSWORD_RULES: readonly PasswordRule[] = [
  { id: "length", label: "At least 8 characters", test: (value) => value.length >= 8 },
  { id: "uppercase", label: "One uppercase letter", test: (value) => /[A-Z]/.test(value) },
  { id: "lowercase", label: "One lowercase letter", test: (value) => /[a-z]/.test(value) },
  { id: "number", label: "One number", test: (value) => /\d/.test(value) },
  {
    id: "special",
    label: `One special character (${PASSWORD_SPECIAL_CHARACTERS})`,
    test: (value) => [...value].some((char) => PASSWORD_SPECIAL_CHARACTERS.includes(char)),
  },
];

const emailField = z
  .string()
  .trim()
  .min(1, "Enter your email address.")
  .pipe(z.email("Enter a valid email address, like name@example.com."));

const newPasswordField = z
  .string()
  .min(1, "Create a password.")
  .refine((value) => PASSWORD_RULES.every((rule) => rule.test(value)), "Your password must meet every rule listed.");

const codeField = z
  .string()
  .min(1, "Enter the 6-digit code from your email.")
  .regex(/^\d{6}$/, "Enter all 6 digits of the code.");

function nameField(label: string) {
  return z
    .string()
    .trim()
    .min(1, `Enter your ${label}.`)
    .max(100, `Your ${label} must be 100 characters or fewer.`);
}

export const signUpFormSchema = z.object({
  firstName: nameField("first name"),
  lastName: nameField("last name"),
  email: emailField,
});

export const verifyCodeFormSchema = z.object({
  code: codeField,
});

export const newPasswordFormSchema = z
  .object({
    password: newPasswordField,
    confirmPassword: z.string().min(1, "Enter your password again."),
  })
  .refine((values) => values.password === values.confirmPassword, {
    message: "The passwords do not match.",
    path: ["confirmPassword"],
  });

export const signInFormSchema = z.object({
  email: emailField,
  password: z.string().min(1, "Enter your password."),
  rememberMe: z.boolean(),
});

export const forgotPasswordFormSchema = z.object({
  email: emailField,
});
