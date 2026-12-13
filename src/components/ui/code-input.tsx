"use client";

import { useLayoutEffect, useRef, type ClipboardEvent, type KeyboardEvent, type Ref } from "react";
import { cn } from "@/lib/utils";

type CodeInputProps = {
  /** Id of the first box. The visible label points at it, and the other boxes derive their ids from it. */
  id: string;
  /** Visible label for the whole group, such as "Verification code". */
  label: string;
  value: string;
  onChange: (value: string) => void;
  length?: number;
  invalid?: boolean;
  /** Ids of the error or hint that describe the code. */
  describedBy?: string;
  disabled?: boolean;
  /** Receives the first box, so a form can move focus to the code on a failed submit. */
  ref?: Ref<HTMLInputElement>;
  onBlur?: () => void;
  className?: string;
};

const DIGITS_ONLY = /\D/g;

/**
 * What the user just entered in a box. Typing into a box that already holds a
 * digit leaves both characters in it, so the new one is the character before
 * the caret. Longer input, such as an autofilled code, is returned whole.
 */
function typedText(box: HTMLInputElement, previous: string | undefined): string {
  const raw = box.value;
  if (previous && raw.length === 2) {
    return raw[(box.selectionStart ?? raw.length) - 1] ?? raw;
  }
  return raw;
}

/**
 * A one-time code entered in separate boxes. Digits fill from the left with
 * no gaps, paste fills every box at once, Backspace and the arrow keys move
 * between boxes, and Enter submits the surrounding form as usual.
 */
export function CodeInput({
  id,
  label,
  value,
  onChange,
  length = 6,
  invalid = false,
  describedBy,
  disabled,
  ref,
  onBlur,
  className,
}: CodeInputProps) {
  const boxes = useRef<Array<HTMLInputElement | null>>([]);
  const labelId = `${id}-label`;
  const digits = value.replace(DIGITS_ONLY, "").slice(0, length);

  // Focus moves after the new value renders; moving it sooner would land on a
  // box that still looks empty and bounce back.
  const focusAfterRender = useRef<number | null>(null);

  function focusBox(index: number) {
    boxes.current[Math.max(0, Math.min(index, length - 1))]?.focus();
  }

  useLayoutEffect(() => {
    if (focusAfterRender.current !== null) {
      focusBox(focusAfterRender.current);
      focusAfterRender.current = null;
    }
  });

  function fillFrom(index: number, typed: string) {
    const incoming = typed.replace(DIGITS_ONLY, "");
    if (incoming === "") {
      return;
    }
    // Overwrite from this box onward and keep any digits after the typed ones.
    const next = (digits.slice(0, index) + incoming + digits.slice(index + incoming.length)).slice(0, length);
    focusAfterRender.current = index + incoming.length;
    onChange(next);
  }

  function handleKeyDown(index: number, event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Backspace") {
      event.preventDefault();
      // An empty box deletes the digit before it, as in a single text field.
      const target = index < digits.length ? index : index - 1;
      if (target >= 0) {
        focusAfterRender.current = target;
        onChange(digits.slice(0, target) + digits.slice(target + 1));
      }
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      focusBox(index - 1);
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      focusBox(Math.min(index + 1, digits.length));
    }
  }

  function handlePaste(index: number, event: ClipboardEvent<HTMLInputElement>) {
    event.preventDefault();
    const pasted = event.clipboardData.getData("text").replace(DIGITS_ONLY, "");
    // A whole code replaces what is there; a fragment continues from this box.
    fillFrom(pasted.length >= length ? 0 : index, pasted);
  }

  return (
    <div role="group" aria-labelledby={labelId} aria-describedby={describedBy} className={cn("flex w-full flex-col gap-2", className)}>
      <label id={labelId} htmlFor={id} className="text-sm font-medium text-label">
        {label}
      </label>
      {/* Boxes shrink together on narrow screens and stop at the design's 60px. */}
      <div className="flex w-full justify-center gap-2.5">
        {Array.from({ length }, (_, index) => (
          <input
            key={index}
            ref={(element) => {
              boxes.current[index] = element;
              if (index === 0 && ref) {
                if (typeof ref === "function") {
                  ref(element);
                } else {
                  ref.current = element;
                }
              }
            }}
            id={index === 0 ? id : `${id}-${index}`}
            type="text"
            inputMode="numeric"
            pattern="[0-9]*"
            autoComplete={index === 0 ? "one-time-code" : "off"}
            aria-label={`Digit ${index + 1} of ${length}`}
            aria-invalid={invalid}
            disabled={disabled}
            value={digits[index] ?? ""}
            onChange={(event) => fillFrom(Math.min(index, digits.length), typedText(event.target, digits[index]))}
            onKeyDown={(event) => handleKeyDown(index, event)}
            onPaste={(event) => handlePaste(index, event)}
            onFocus={(event) => {
              // Keep the digits contiguous: a click past the end lands on the next empty box.
              if (index > digits.length) {
                focusBox(digits.length);
              } else {
                event.target.select();
              }
            }}
            onBlur={onBlur}
            className={cn(
              "aspect-square min-w-0 max-w-15 flex-1 rounded-control border border-input bg-card text-center text-2xl text-label outline-none transition-colors",
              "focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring disabled:opacity-50",
              "aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20",
            )}
          />
        ))}
      </div>
    </div>
  );
}
