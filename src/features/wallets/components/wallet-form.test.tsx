import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { apiWallet } from "@/test/fixtures/dashboard";
import { expectNoAxeViolations } from "@/test/axe";
import { createWallet } from "../api";
import { WalletForm } from "./wallet-form";

const PROXY = `${window.location.origin}/api/proxy`;
const CATEGORIES = [
  { id: "00000000-0000-4000-8000-000000000011", name: "Emergency", slug: "emergency" },
  { id: "00000000-0000-4000-8000-000000000012", name: "Savings", slug: "savings" },
];
const COLOURS = [
  { key: "green", hex: "#22A447" },
  { key: "orange", hex: "#F5582A" },
];

const server = setupServer(
  http.get(`${PROXY}/categories`, () => HttpResponse.json(CATEGORIES)),
  http.get(`${PROXY}/wallets/accent-colors`, () => HttpResponse.json(COLOURS)),
);
beforeAll(() => server.listen({ onUnhandledFrame: "error" }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

function renderForm() {
  const onSaved = vi.fn();
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } })}>
      <WalletForm onSubmit={createWallet} onSaved={onSaved} />
    </QueryClientProvider>,
  );
  return { user: userEvent.setup(), onSaved };
}

async function chooseCategory(user: ReturnType<typeof userEvent.setup>, name: string) {
  await user.click(screen.getByRole("combobox", { name: "Category" }));
  await user.click(await screen.findByRole("option", { name }));
}

describe("WalletForm (create)", () => {
  it("labels every accent colour in words, not just with its swatch", async () => {
    renderForm();
    const group = await screen.findByRole("radiogroup");
    expect(group.closest("fieldset")).toHaveAccessibleName("Accent colour");
    expect(screen.getByRole("radio", { name: "green" })).toBeChecked();
    expect(screen.getByRole("radio", { name: "orange" })).not.toBeChecked();
  });

  it("shows errors on empty required fields and focuses the first", async () => {
    const { user } = renderForm();
    await user.click(await screen.findByRole("button", { name: "Save wallet" }));

    const name = screen.getByLabelText("Wallet name");
    expect(name).toHaveAccessibleDescription("Enter a wallet name.");
    expect(name).toHaveFocus();
    expect(screen.getByRole("combobox", { name: "Category" })).toHaveAccessibleDescription("Choose a category.");
  });

  it("asks for a target once the other fields are valid, unless there is none", async () => {
    const { user } = renderForm();
    await user.type(await screen.findByLabelText("Wallet name"), "Rent");
    await chooseCategory(user, "Emergency");
    await user.click(screen.getByRole("button", { name: "Save wallet" }));
    expect(screen.getByLabelText("Budget target amount")).toHaveAccessibleDescription("Enter a target amount, or tick “No target amount”.");
  });

  it("sends the target in kobo and reports which button was used", async () => {
    let sent: unknown;
    server.use(
      http.post(`${PROXY}/wallets`, async ({ request }) => {
        sent = await request.json();
        return HttpResponse.json({ ...apiWallet, name: "School fees" }, { status: 201 });
      }),
    );
    const { user, onSaved } = renderForm();
    await user.type(await screen.findByLabelText("Wallet name"), "School fees");
    await chooseCategory(user, "Savings");
    await user.type(screen.getByLabelText("Budget target amount"), "1,500,000.50");
    await user.click(screen.getByRole("radio", { name: "orange" }));
    await user.click(screen.getByRole("button", { name: "Save and create split rule" }));

    await vi.waitFor(() => expect(onSaved).toHaveBeenCalled());
    expect(sent).toEqual({ name: "School fees", categoryId: CATEGORIES[1].id, accentColor: "orange", targetAmount: 150000050 });
    expect(onSaved).toHaveBeenCalledWith(expect.objectContaining({ name: "School fees" }), "save-and-rule");
  });

  it("sends a null target when 'No target amount' is ticked", async () => {
    let sent: { targetAmount?: unknown } = {};
    server.use(
      http.post(`${PROXY}/wallets`, async ({ request }) => {
        sent = (await request.json()) as typeof sent;
        return HttpResponse.json({ ...apiWallet, targetAmount: null }, { status: 201 });
      }),
    );
    const { user, onSaved } = renderForm();
    await user.type(await screen.findByLabelText("Wallet name"), "Rent");
    await chooseCategory(user, "Emergency");
    await user.click(screen.getByLabelText("No target amount"));
    expect(screen.getByLabelText("Budget target amount")).toBeDisabled();
    await user.click(screen.getByRole("button", { name: "Save wallet" }));

    await vi.waitFor(() => expect(onSaved).toHaveBeenCalledWith(expect.anything(), "save"));
    expect(sent.targetAmount).toBeNull();
  });

  it("rejects a target with more than 2 decimal places", async () => {
    const { user } = renderForm();
    await user.type(await screen.findByLabelText("Budget target amount"), "100.999");
    await user.click(screen.getByRole("button", { name: "Save wallet" }));
    expect(screen.getByLabelText("Budget target amount")).toHaveAccessibleDescription("Use at most 2 decimal places.");
  });
});

describe("WalletForm accessibility", () => {
  it("has no axe violations once its options have loaded", async () => {
    renderForm();
    await screen.findByRole("radiogroup");
    await expectNoAxeViolations(document.body);
  });
});
