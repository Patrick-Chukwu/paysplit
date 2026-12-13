import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { describe, it, vi } from "vitest";
import { expectNoAxeViolations } from "@/test/axe";
import { ForgotPasswordForm } from "./forgot-password-form";
import { NewPasswordForm } from "./new-password-form";
import { SignInForm } from "./sign-in-form";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));

function renderWithClient(ui: ReactNode) {
  render(<QueryClientProvider client={new QueryClient()}>{ui}</QueryClientProvider>);
  return userEvent.setup();
}

describe("auth forms accessibility", () => {
  it("sign in has no axe violations, empty or showing errors", async () => {
    const user = renderWithClient(<SignInForm />);
    await expectNoAxeViolations(document.body);
    await user.click(screen.getByRole("button", { name: "Confirm" }));
    await expectNoAxeViolations(document.body);
  });

  it("forgot password has no axe violations", async () => {
    renderWithClient(<ForgotPasswordForm />);
    await expectNoAxeViolations(document.body);
  });

  it("new password has no axe violations, empty or showing errors", async () => {
    const user = renderWithClient(
      <NewPasswordForm onSubmit={vi.fn()} onSuccess={vi.fn()} action="set-password" submitLabel="Create password" pendingLabel="Creating…" />,
    );
    await expectNoAxeViolations(document.body);
    await user.click(screen.getByRole("button", { name: "Create password" }));
    await expectNoAxeViolations(document.body);
  });
});
