/*
 * Raw API bodies in the shapes the sandbox returned, with fake ids and
 * tokens. They keep the internal fields the API sends (roleId, role,
 * deletedAt and so on) so tests can prove those fields are stripped.
 */

export const TEST_TOKEN = "test-token";
export const TEST_SETUP_TOKEN = "test-setup-token";

export const apiUser = {
  id: "00000000-0000-4000-8000-000000000001",
  createdAt: "2026-12-10T09:16:02.123Z",
  updatedAt: "2026-12-10T09:29:05.931Z",
  deletedAt: null,
  email: "ada@example.com",
  firstName: "Ada",
  lastName: "Obi",
  phoneNumber: null,
  countryCode: null,
  currencyCode: null,
  profileImageUrl: null,
  isEmailVerified: true,
  passwordSetAt: "2026-12-10T09:29:05.820Z",
  kycStatus: "not_started",
  isActive: true,
  roleId: "00000000-0000-4000-8000-000000000002",
  lastLoginAt: "2026-12-10T09:29:05.820Z",
  deactivatedAt: null,
  role: "user",
};

export const apiOnboarding = {
  emailVerified: true,
  passwordSet: true,
  profileCompleted: false,
  kycStatus: "not_started",
  kyc: { identityStatus: "not_started", livenessStatus: "not_started" },
  setupChecklist: {
    salaryDateSet: false,
    hasWallet: false,
    hasBeneficiary: false,
    hasSplitRule: false,
    completed: false,
  },
  progress: { signupCompleted: true, kycCompleted: false, setupCompleted: false, percent: 34 },
  nextStep: "kyc",
};

/** The body of /auth/login and /auth/password/set. */
export const apiAuthTokenResponse = {
  accessToken: TEST_TOKEN,
  tokenType: "Bearer",
  expiresIn: 86400,
  user: apiUser,
  onboarding: apiOnboarding,
};

export const apiVerifyEmailResponse = {
  message: "Email verified. Create a password to finish setting up your account.",
  setupToken: TEST_SETUP_TOKEN,
  setupTokenExpiresIn: 900,
  user: { ...apiUser, passwordSetAt: null },
};

export const apiSignupResponse = {
  message: "Account created. Enter the code we sent to your email.",
  email: "ada@example.com",
  resendAvailableInSeconds: 60,
};

/** The user as the browser should receive it: internal fields removed. */
export const browserUser = {
  id: apiUser.id,
  email: apiUser.email,
  firstName: apiUser.firstName,
  lastName: apiUser.lastName,
  phoneNumber: apiUser.phoneNumber,
  countryCode: apiUser.countryCode,
  currencyCode: apiUser.currencyCode,
  profileImageUrl: apiUser.profileImageUrl,
  isEmailVerified: apiUser.isEmailVerified,
  passwordSetAt: apiUser.passwordSetAt,
  kycStatus: apiUser.kycStatus,
  createdAt: apiUser.createdAt,
};
