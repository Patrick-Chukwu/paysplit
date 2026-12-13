import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import {
  apiDashboardSummary,
  apiSalaryAccount,
  apiSplitRulesSummary,
  apiWallet,
  cashFlow,
} from "@/test/fixtures/dashboard";
import { apiOnboarding, browserUser } from "@/test/fixtures/auth";
import { kycStatus, onboarding } from "@/test/fixtures/kyc";
import { DashboardView } from "./dashboard-view";

vi.mock("next/navigation", () => ({
  useSearchParams: () => new URLSearchParams(),
  useRouter: () => ({ replace: vi.fn(), push: vi.fn() }),
  usePathname: () => "/dashboard",
}));

const PROXY = `${window.location.origin}/api/proxy`;
const server = setupServer(
  http.get(`${PROXY}/dashboard/summary`, () => HttpResponse.json(apiDashboardSummary)),
  http.get(`${PROXY}/dashboard/cash-flow`, () => HttpResponse.json(cashFlow([{ period: "2026-11" }, { period: "2026-12" }]))),
  http.get(`${PROXY}/salary-account`, () => HttpResponse.json(apiSalaryAccount)),
  http.get(`${PROXY}/split-rules/summary`, () => HttpResponse.json(apiSplitRulesSummary)),
  http.get(`${PROXY}/wallets`, () => HttpResponse.json([apiWallet])),
  http.get(`${PROXY}/kyc/status`, () => HttpResponse.json(kycStatus())),
  http.get(`${PROXY}/setup/progress`, () => HttpResponse.json({ onboarding: onboarding() })),
  http.get(`${PROXY}/notifications`, () => HttpResponse.json({ data: [], pagination: { total: 0, page: 1, limit: 3, pages: 0 }, unreadCount: 0 })),
  http.get(`${PROXY}/auth/me`, () => HttpResponse.json({ user: browserUser, onboarding: apiOnboarding })),
  http.get(`${PROXY}/transactions`, () => HttpResponse.json({ data: [], pagination: { total: 0, page: 1, limit: 5, pages: 0 } })),
);

beforeAll(() => server.listen({ onUnhandledFrame: "error" }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());
beforeEach(() => window.localStorage.clear());

function renderDashboard() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={queryClient}>
      <DashboardView />
    </QueryClientProvider>,
  );
}

describe("DashboardView", () => {
  it("keeps the other cards working when one endpoint fails", async () => {
    server.use(
      http.get(`${PROXY}/split-rules/summary`, () =>
        HttpResponse.json({ message: "boom", error: "Internal Server Error", statusCode: 500 }, { status: 500 }),
      ),
    );
    renderDashboard();

    const allocation = screen.getByRole("region", { name: "Split Allocation" });
    expect(await within(allocation).findByText("We could not load your split allocation.")).toBeInTheDocument();
    expect(within(allocation).getByRole("button", { name: "Try again" })).toBeInTheDocument();

    expect(await screen.findByText("Emergency Fund")).toBeInTheDocument();
    const wallets = screen.getByRole("region", { name: "Total in Wallets" });
    expect(await within(wallets).findByText("1 Active wallet")).toBeInTheDocument();
  });

  it("labels the split date as expected, never confirmed", async () => {
    // The API sends the date as a Lagos calendar date, as sampled on 2026-12-13.
    server.use(
      http.get(`${PROXY}/dashboard/summary`, () =>
        HttpResponse.json({ ...apiDashboardSummary, nextSplitRun: { date: "2026-12-28", fundStatus: "unavailable" } }),
      ),
    );
    renderDashboard();
    const nextRun = screen.getByRole("region", { name: "Expected Next Split Run" });
    expect(await within(nextRun).findByText("Dec 28, 2026")).toBeInTheDocument();
    expect(within(nextRun).getByText("Unavailable")).toBeInTheDocument();
    expect(screen.queryByText(/confirmed/i)).not.toBeInTheDocument();
  });

  it("explains that the account number comes after verification, with the onboarding banner", async () => {
    renderDashboard();
    expect(await screen.findByText(/dedicated account number once your identity is verified/)).toBeInTheDocument();
    const banner = await screen.findByRole("region", { name: "Complete Onboarding" });
    expect(within(banner).getByRole("button", { name: "Complete Onboarding" })).toBeInTheDocument();
  });

  it("shows provisioning as its own state", async () => {
    server.use(http.get(`${PROXY}/salary-account`, () => HttpResponse.json({ ...apiSalaryAccount, status: "pending" })));
    renderDashboard();
    expect(await screen.findByText("Setting up your account number.")).toBeInTheDocument();
  });

  it("shows the active account's masked number and owner, with a link to its details", async () => {
    server.use(
      http.get(`${PROXY}/salary-account`, () =>
        HttpResponse.json({ ...apiSalaryAccount, status: "active", accountNumber: "1029384756", maskedAccountNumber: "*****4756", bankName: "Providus Bank", balance: 85000000 }),
      ),
    );
    renderDashboard();
    const account = screen.getByRole("region", { name: "Salary Account Balance" });
    expect(await within(account).findByText("₦850,000")).toBeInTheDocument();
    expect(within(account).getByText("Account number ending 4756")).toBeInTheDocument();
    expect(within(account).getByRole("link", { name: "View Account Details" })).toHaveAttribute("href", "/settings/salary-account");
  });

  it("hides every amount with the eye toggle and remembers the choice", async () => {
    server.use(http.get(`${PROXY}/salary-account`, () => HttpResponse.json({ ...apiSalaryAccount, balance: 85000000 })));
    renderDashboard();
    const account = screen.getByRole("region", { name: "Salary Account Balance" });
    await within(account).findByText("₦850,000");
    const toggle = within(account).getByRole("button", { name: "Hide amounts" });
    expect(toggle).toHaveAttribute("aria-pressed", "false");

    await userEvent.setup().click(toggle);

    expect(toggle).toHaveAttribute("aria-pressed", "true");
    expect(within(account).queryByText("₦850,000")).not.toBeInTheDocument();
    expect(within(account).getByText("hidden")).toBeInTheDocument();
    const wallets = screen.getByRole("region", { name: "Total in Wallets" });
    expect(within(wallets).getByText("hidden")).toBeInTheDocument();
    expect(window.localStorage.getItem("paysplit.dashboard.hideAmounts")).toBe("1");
  });

  it("offers to create a wallet when there are none", async () => {
    server.use(http.get(`${PROXY}/wallets`, () => HttpResponse.json([])));
    renderDashboard();
    expect(await screen.findByText("No wallet yet")).toBeInTheDocument();
  });
});
