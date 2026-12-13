import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import {
  apiDashboardSummary,
  apiSalaryAccount,
  apiSplitRulesSummary,
  apiWallet,
  cashFlow,
} from "@/test/fixtures/dashboard";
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
);

beforeAll(() => server.listen({ onUnhandledFrame: "error" }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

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
    expect(await within(wallets).findByText("1 active wallet")).toBeInTheDocument();
  });

  it("labels the salary and split dates as expected, never confirmed", async () => {
    renderDashboard();
    const nextRun = screen.getByRole("region", { name: "Expected Next Split Run" });
    expect(await within(nextRun).findByText("Dec 28, 2026")).toBeInTheDocument();
    expect(within(nextRun).getByText("Expected salary")).toBeInTheDocument();
    expect(screen.queryByText(/confirmed/i)).not.toBeInTheDocument();
  });

  it("shows salary as expected but not received when nothing arrived this month", async () => {
    vi.setSystemTime(new Date("2026-12-10T12:00:00+01:00"));
    renderDashboard();
    expect(await screen.findByText(/Not received yet this month/)).toHaveTextContent("Expected on Dec 28, 2026");
    vi.useRealTimers();
  });

  it("explains that the account number comes after verification, with the verification banner", async () => {
    renderDashboard();
    expect(await screen.findByText(/dedicated account number once your identity is verified/)).toBeInTheDocument();
    expect(await screen.findByRole("region", { name: "Verification status" })).toBeInTheDocument();
  });

  it("shows provisioning as its own state", async () => {
    server.use(http.get(`${PROXY}/salary-account`, () => HttpResponse.json({ ...apiSalaryAccount, status: "pending" })));
    renderDashboard();
    expect(await screen.findByText("Setting up your account number.")).toBeInTheDocument();
  });

  it("shows the active account number with a copy button", async () => {
    server.use(
      http.get(`${PROXY}/salary-account`, () =>
        HttpResponse.json({ ...apiSalaryAccount, status: "active", accountNumber: "1029384756", bankName: "Providus Bank", balance: 85000000 }),
      ),
    );
    renderDashboard();
    expect(await screen.findByText("1029384756")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Copy account number" })).toBeInTheDocument();
    const account = screen.getByRole("region", { name: "Salary Account Balance" });
    expect(within(account).getByText("₦850,000")).toBeInTheDocument();
  });

  it("offers to create a wallet when there are none", async () => {
    server.use(http.get(`${PROXY}/wallets`, () => HttpResponse.json([])));
    renderDashboard();
    expect(await screen.findByText("No wallet yet")).toBeInTheDocument();
  });
});
