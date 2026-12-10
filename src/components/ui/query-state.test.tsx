import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { QueryState } from "./query-state";

function renderState(query: { data: string[] | undefined; isPending: boolean; refetch?: () => void }) {
  render(
    <QueryState
      query={{ refetch: vi.fn(), ...query }}
      loading={<p>Skeleton</p>}
      isEmpty={(data) => data.length === 0}
      empty={<p>Nothing yet</p>}
      errorMessage="Could not load."
    >
      {(data) => <p>{data.join(", ")}</p>}
    </QueryState>,
  );
}

describe("QueryState", () => {
  it("marks the skeleton busy while loading", () => {
    renderState({ data: undefined, isPending: true });
    expect(screen.getByText("Skeleton").parentElement).toHaveAttribute("aria-busy", "true");
  });

  it("announces a failure and retries on request", async () => {
    const refetch = vi.fn();
    renderState({ data: undefined, isPending: false, refetch });
    expect(screen.getByRole("alert")).toHaveTextContent("Could not load.");
    await userEvent.setup().click(screen.getByRole("button", { name: "Try again" }));
    expect(refetch).toHaveBeenCalled();
  });

  it("shows the empty state for empty data", () => {
    renderState({ data: [], isPending: false });
    expect(screen.getByText("Nothing yet")).toBeInTheDocument();
  });

  it("keeps data on screen when a later refetch fails", () => {
    renderState({ data: ["Rent"], isPending: false });
    expect(screen.getByText("Rent")).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });
});
