import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it } from "vitest";
import { CodeInput } from "./code-input";

function ControlledCodeInput({ initial = "" }: { initial?: string }) {
  const [value, setValue] = useState(initial);
  return (
    <>
      <CodeInput id="code" label="Verification code" value={value} onChange={setValue} describedBy="code-error" invalid />
      <p id="code-error">Enter all 6 digits.</p>
      <output data-testid="value">{value}</output>
    </>
  );
}

function boxes() {
  return screen.getAllByRole("textbox");
}

describe("CodeInput", () => {
  it("is one labelled group of six numeric boxes", () => {
    render(<ControlledCodeInput />);
    const group = screen.getByRole("group", { name: "Verification code" });
    expect(group).toHaveAccessibleDescription("Enter all 6 digits.");
    expect(boxes()).toHaveLength(6);
    boxes().forEach((box, index) => {
      expect(box).toHaveAttribute("inputmode", "numeric");
      expect(box).toHaveAccessibleName(`Digit ${index + 1} of 6`);
      expect(box).toHaveAttribute("aria-invalid", "true");
    });
    expect(boxes()[0]).toHaveAttribute("autocomplete", "one-time-code");
  });

  it("focuses the first box when the label is clicked", async () => {
    const user = userEvent.setup();
    render(<ControlledCodeInput />);
    await user.click(screen.getByText("Verification code"));
    expect(boxes()[0]).toHaveFocus();
  });

  it("moves to the next box as digits are typed and ignores other characters", async () => {
    const user = userEvent.setup();
    render(<ControlledCodeInput />);
    await user.click(boxes()[0]);
    await user.keyboard("1a2 3");
    expect(screen.getByTestId("value")).toHaveTextContent("123");
    expect(boxes()[3]).toHaveFocus();
  });

  it("fills every box from a pasted code, ignoring spaces and dashes", async () => {
    const user = userEvent.setup();
    render(<ControlledCodeInput />);
    await user.click(boxes()[0]);
    await user.paste("873-816");
    expect(screen.getByTestId("value")).toHaveTextContent("873816");
    expect(boxes().map((box) => (box as HTMLInputElement).value)).toEqual(["8", "7", "3", "8", "1", "6"]);
  });

  it("replaces the whole code when a full code is pasted into a later box", async () => {
    const user = userEvent.setup();
    render(<ControlledCodeInput initial="11" />);
    await user.click(boxes()[2]);
    await user.paste("654321");
    expect(screen.getByTestId("value")).toHaveTextContent("654321");
  });

  it("deletes backwards with Backspace from an empty box", async () => {
    const user = userEvent.setup();
    render(<ControlledCodeInput initial="123" />);
    await user.click(boxes()[3]);
    await user.keyboard("{Backspace}");
    expect(screen.getByTestId("value")).toHaveTextContent(/^12$/);
    expect(boxes()[2]).toHaveFocus();
  });

  it("sends a click past the end to the next empty box", async () => {
    const user = userEvent.setup();
    render(<ControlledCodeInput initial="12" />);
    await user.click(boxes()[5]);
    expect(boxes()[2]).toHaveFocus();
  });

  it("overwrites a digit without losing the ones after it", async () => {
    const user = userEvent.setup();
    render(<ControlledCodeInput initial="123456" />);
    await user.click(boxes()[1]);
    await user.keyboard("9");
    expect(screen.getByTestId("value")).toHaveTextContent("193456");
  });

  it("moves between boxes with the arrow keys", async () => {
    const user = userEvent.setup();
    render(<ControlledCodeInput initial="1234" />);
    await user.click(boxes()[2]);
    await user.keyboard("{ArrowLeft}");
    expect(boxes()[1]).toHaveFocus();
    await user.keyboard("{ArrowRight}{ArrowRight}");
    expect(boxes()[3]).toHaveFocus();
  });
});
