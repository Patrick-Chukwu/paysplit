/**
 * Every TanStack Query key in the app. Each feature's keys start with the
 * feature name, so `queryClient.invalidateQueries({ queryKey: queryKeys.wallets.all })`
 * refreshes every wallet query at once. Filter objects come from the URL and
 * are part of the key, so each filter combination is cached separately.
 */

type Filters = Record<string, string | number | boolean | undefined>;

export const queryKeys = {
  auth: {
    all: ["auth"] as const,
    me: () => [...queryKeys.auth.all, "me"] as const,
  },
  kyc: {
    all: ["kyc"] as const,
    countries: () => [...queryKeys.kyc.all, "countries"] as const,
    status: () => [...queryKeys.kyc.all, "status"] as const,
  },
  profile: {
    all: ["profile"] as const,
    detail: () => [...queryKeys.profile.all, "detail"] as const,
    notificationPreferences: () => [...queryKeys.profile.all, "notification-preferences"] as const,
  },
  salaryAccount: {
    all: ["salary-account"] as const,
    detail: () => [...queryKeys.salaryAccount.all, "detail"] as const,
  },
  notifications: {
    all: ["notifications"] as const,
    list: (filters: Filters = {}) => [...queryKeys.notifications.all, "list", filters] as const,
  },
  setup: {
    all: ["setup"] as const,
    income: () => [...queryKeys.setup.all, "income"] as const,
    progress: () => [...queryKeys.setup.all, "progress"] as const,
  },
  categories: {
    all: ["categories"] as const,
  },
  banks: {
    all: ["banks"] as const,
  },
  wallets: {
    all: ["wallets"] as const,
    list: () => [...queryKeys.wallets.all, "list"] as const,
    accentColors: () => [...queryKeys.wallets.all, "accent-colors"] as const,
    activity: (filters: Filters = {}) => [...queryKeys.wallets.all, "activity", filters] as const,
    detail: (id: string) => [...queryKeys.wallets.all, "detail", id] as const,
    transactions: (id: string, filters: Filters = {}) =>
      [...queryKeys.wallets.detail(id), "transactions", filters] as const,
  },
  beneficiaries: {
    all: ["beneficiaries"] as const,
    list: (filters: Filters = {}) => [...queryKeys.beneficiaries.all, "list", filters] as const,
    detail: (id: string) => [...queryKeys.beneficiaries.all, "detail", id] as const,
    transactions: (id: string, filters: Filters = {}) =>
      [...queryKeys.beneficiaries.detail(id), "transactions", filters] as const,
    resolve: (bankCode: string, accountNumber: string) =>
      [...queryKeys.beneficiaries.all, "resolve", bankCode, accountNumber] as const,
  },
  splitRules: {
    all: ["split-rules"] as const,
    summary: () => [...queryKeys.splitRules.all, "summary"] as const,
    list: (filters: Filters = {}) => [...queryKeys.splitRules.all, "list", filters] as const,
    detail: (id: string) => [...queryKeys.splitRules.all, "detail", id] as const,
  },
  splitRuns: {
    all: ["split-runs"] as const,
    list: (filters: Filters = {}) => [...queryKeys.splitRuns.all, "list", filters] as const,
    detail: (id: string) => [...queryKeys.splitRuns.all, "detail", id] as const,
  },
  transactions: {
    all: ["transactions"] as const,
    list: (filters: Filters = {}) => [...queryKeys.transactions.all, "list", filters] as const,
    detail: (id: string) => [...queryKeys.transactions.all, "detail", id] as const,
  },
  dashboard: {
    all: ["dashboard"] as const,
    summary: () => [...queryKeys.dashboard.all, "summary"] as const,
    cashFlow: (filters: Filters = {}) => [...queryKeys.dashboard.all, "cash-flow", filters] as const,
  },
};
