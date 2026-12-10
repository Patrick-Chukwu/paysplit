import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { apiSignupResponse } from "@/test/fixtures/auth";
import { expectNoAxeViolations } from "@/test/axe";
import { SignUpForm } from "./sign-up-form";

const router = vi.hoisted(() => ({ push: vi.fn(), replace: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => router }));

const SIGNUP_URL = `${window.location.origin}/api/proxy/auth/signup`;
const server = setupServer();

beforeAll(() => server.listen({ onUnhandledFrame: "error" }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());
beforeEach(() => {
  router.push.mockReset();
  window.sessionStorage.clear();
});

function renderForm() {
  const queryClient = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
  render(
    <QueryClientProvider client={queryClient}>
      <SignUpForm />
    </QueryClientProvider>,
  );
  return {
    user: userEvent.setup(),
    firstName: () => screen.getByLabelText("First name"),
    lastName: () => screen.getByLabelText("Last name"),
    email: () => screen.getByLabelText("Email address"),
    submit: () => screen.getByRole("button", { name: "Sign up" }),
  };
}

describe("SignUpForm validation", () => {
  it("shows an error on every empty field and focuses the first", async () => {
    const { user, firstName, lastName, email, submit } = renderForm();
    await user.click(submit());

    expect(firstName()).toHaveAccessibleDescription("Enter your first name.");
    expect(lastName()).toHaveAccessibleDescription("Enter your last name.");
    expect(email()).toHaveAccessibleDescription("Enter your email address.");
    for (const field of [firstName(), lastName(), email()]) {
      expect(field).toHaveAttribute("aria-invalid", "true");
    }
    expect(firstName()).toHaveFocus();
  });

  it("focuses the first invalid field, not the first field", async () => {
    const { user, firstName, lastName, email, submit } = renderForm();
    await user.type(firstName(), "Ada");
    await user.type(lastName(), "Obi");
    await user.type(email(), "ada@");
    await user.click(submit());

    expect(email()).toHaveAccessibleDescription("Enter a valid email address, like name@example.com.");
    expect(email()).toHaveFocus();
    expect(firstName()).toHaveAttribute("aria-invalid", "false");
  });

  it("treats names of only spaces as empty", async () => {
    const { user, firstName, submit } = renderForm();
    await user.type(firstName(), "   ");
    await user.click(submit());
    expect(firstName()).toHaveAccessibleDescription("Enter your first name.");
  });

  it("limits names to the API's 100 characters", async () => {
    const { user, lastName, submit } = renderForm();
    await user.click(lastName());
    await user.paste("x".repeat(101));
    await user.click(submit());
    expect(lastName()).toHaveAccessibleDescription("Your last name must be 100 characters or fewer.");
  });

  it("does not call the API while the form is invalid", async () => {
    let called = false;
    server.use(
      http.post(SIGNUP_URL, () => {
        called = true;
        return HttpResponse.json(apiSignupResponse, { status: 201 });
      }),
    );
    const { user, submit } = renderForm();
    await user.click(submit());
    expect(called).toBe(false);
  });
});

describe("SignUpForm submission", () => {
  it("submits with Enter, trims the values and moves to the code step", async () => {
    let sent: unknown;
    server.use(
      http.post(SIGNUP_URL, async ({ request }) => {
        sent = await request.json();
        return HttpResponse.json(apiSignupResponse, { status: 201 });
      }),
    );
    const { user, firstName, lastName, email } = renderForm();
    await user.type(firstName(), " Ada ");
    await user.type(lastName(), "Obi");
    await user.type(email(), "ada@example.com{Enter}");

    expect(await vi.waitFor(() => router.push.mock.calls[0])).toEqual(["/sign-up/verify"]);
    expect(sent).toEqual({ firstName: "Ada", lastName: "Obi", email: "ada@example.com" });
    const stored = JSON.parse(window.sessionStorage.getItem("paysplit.pending.sign-up") ?? "{}");
    expect(stored.email).toBe("ada@example.com");
  });

  it("disables the button and shows progress while the request runs", async () => {
    let release: () => void = () => undefined;
    server.use(
      http.post(SIGNUP_URL, async () => {
        await new Promise<void>((resolve) => (release = resolve));
        return HttpResponse.json(apiSignupResponse, { status: 201 });
      }),
    );
    const { user, firstName, lastName, email, submit } = renderForm();
    await user.type(firstName(), "Ada");
    await user.type(lastName(), "Obi");
    await user.type(email(), "ada@example.com");
    await user.click(submit());

    const pending = await screen.findByRole("button", { name: "Creating account…" });
    expect(pending).toBeDisabled();
    release();
    await vi.waitFor(() => expect(router.push).toHaveBeenCalled());
  });

  it("shows a friendly duplicate-email error on the email field, not the server's text", async () => {
    server.use(
      http.post(SIGNUP_URL, () =>
        HttpResponse.json(
          { message: "<b>Raw</b> server message", error: "Conflict", statusCode: 409 },
          { status: 409 },
        ),
      ),
    );
    const { user, firstName, lastName, email, submit } = renderForm();
    await user.type(firstName(), "Ada");
    await user.type(lastName(), "Obi");
    await user.type(email(), "ada@example.com");
    await user.click(submit());

    await vi.waitFor(() =>
      expect(email()).toHaveAccessibleDescription("An account with this email already exists. Sign in instead."),
    );
    expect(email()).toHaveFocus();
    expect(screen.queryByText(/Raw/)).not.toBeInTheDocument();
    expect(router.push).not.toHaveBeenCalled();
  });

  it("shows a form-level alert and focuses it when the service fails", async () => {
    server.use(http.post(SIGNUP_URL, () => HttpResponse.json({ message: "boom", error: "Internal Server Error", statusCode: 500 }, { status: 500 })));
    const { user, firstName, lastName, email, submit } = renderForm();
    await user.type(firstName(), "Ada");
    await user.type(lastName(), "Obi");
    await user.type(email(), "ada@example.com");
    await user.click(submit());

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("PaySplit is having trouble right now. Please try again in a few minutes.");
    expect(alert).toHaveFocus();
  });
});

describe("SignUpForm accessibility", () => {
  it("has no axe violations, empty or showing errors", async () => {
    const { user, submit } = renderForm();
    await expectNoAxeViolations(document.body);
    await user.click(submit());
    await expectNoAxeViolations(document.body);
  });
});
