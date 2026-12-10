import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { CopyButton } from "./copy-button";

describe("CopyButton", () => {
  it("copies the value and announces it in a live region", async () => {
    const user = userEvent.setup();
    render(<CopyButton value="1029384756" label="Copy account number" />);
    const status = screen.getByRole("status");
    expect(status).toHaveTextContent("");

    await user.click(screen.getByRole("button", { name: "Copy account number" }));

    expect(await navigator.clipboard.readText()).toBe("1029384756");
    expect(status).toHaveTextContent("Copied");
  });

  it("says so when the clipboard is unavailable", async () => {
    const user = userEvent.setup();
    render(<CopyButton value="1029384756" label="Copy account number" />);
    vi.spyOn(navigator.clipboard, "writeText").mockRejectedValueOnce(new Error("blocked"));

    await user.click(screen.getByRole("button", { name: "Copy account number" }));

    expect(screen.getByRole("status")).toHaveTextContent("Could not copy");
  });
});
