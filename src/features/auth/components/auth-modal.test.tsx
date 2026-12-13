import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AuthModal } from "./auth-modal";

const router = vi.hoisted(() => ({ push: vi.fn(), replace: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => router }));

beforeEach(() => {
  router.push.mockReset();
});

describe("AuthModal", () => {
  it("closes on Escape and returns to the landing page", async () => {
    render(
      <AuthModal title="Welcome back!" description="Please enter your details, to log in to your account">
        <input aria-label="Email" />
      </AuthModal>,
    );
    const dialog = screen.getByRole("dialog", { name: "Welcome back!" });
    expect(dialog).toHaveFocus();

    await userEvent.setup().keyboard("{Escape}");

    expect(router.push).toHaveBeenCalledWith("/");
  });
});
