import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { apiOnboarding, browserUser } from "@/test/fixtures/auth";
import { apiDashboardSummary, apiSalaryAccount } from "@/test/fixtures/dashboard";
import { UserMenu } from "./user-menu";

const PROXY = `${window.location.origin}/api/proxy`;
let loggedOut = false;
const server = setupServer(
  http.get(`${PROXY}/auth/me`, () => HttpResponse.json({ user: browserUser, onboarding: apiOnboarding })),
  http.get(`${PROXY}/dashboard/summary`, () => HttpResponse.json(apiDashboardSummary)),
  http.get(`${PROXY}/salary-account`, () => HttpResponse.json(apiSalaryAccount)),
  http.post(`${window.location.origin}/api/auth/logout`, () => {
    loggedOut = true;
    return new HttpResponse(null, { status: 204 });
  }),
);

beforeAll(() => server.listen({ onUnhandledFrame: "error" }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

describe("UserMenu sign-out", () => {
  it("confirms before signing out: Cancel returns to the avatar, Sign out clears the cache and leaves", async () => {
    const replace = vi.fn();
    vi.stubGlobal("location", { ...window.location, replace });
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const clear = vi.spyOn(queryClient, "clear");
    render(
      <QueryClientProvider client={queryClient}>
        <UserMenu />
      </QueryClientProvider>,
    );
    const user = userEvent.setup();
    const [avatar] = await screen.findAllByRole("button", { name: /^Account menu for Ada Obi/ });

    await user.click(avatar!);
    await user.click(await screen.findByRole("button", { name: "Log Out" }));
    const dialog = await screen.findByRole("dialog", { name: "Sign out of Paysplit?" });
    await user.click(screen.getByRole("button", { name: "Cancel" }));
    expect(dialog).not.toBeInTheDocument();
    expect(avatar).toHaveFocus();
    expect(loggedOut).toBe(false);

    await user.click(avatar!);
    await user.click(await screen.findByRole("button", { name: "Log Out" }));
    await user.click(await screen.findByRole("button", { name: "Sign out" }));

    await vi.waitFor(() => expect(replace).toHaveBeenCalledWith("/sign-in"));
    expect(loggedOut).toBe(true);
    expect(clear).toHaveBeenCalled();
    vi.unstubAllGlobals();
  });
});
