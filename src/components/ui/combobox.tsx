"use client";

import { CheckIcon, ChevronDownIcon } from "lucide-react";
import { useId, useMemo, useRef, useState, type KeyboardEvent, type Ref } from "react";
import { cn } from "@/lib/utils";

export type ComboboxOption = { value: string; label: string };

type ComboboxProps = {
  id: string;
  options: readonly ComboboxOption[];
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  "aria-invalid"?: boolean;
  "aria-describedby"?: string;
  ref?: Ref<HTMLInputElement>;
  onBlur?: () => void;
  /** Long lists are cut to this many matches; typing narrows them. */
  maxResults?: number;
};

/**
 * A text input that filters a list, following the ARIA combobox pattern:
 * arrow keys move through matches, Enter picks one, Escape closes the list,
 * and the number of matches is announced as the user types.
 */
export function Combobox({
  id,
  options,
  value,
  onChange,
  placeholder,
  "aria-invalid": invalid,
  "aria-describedby": describedBy,
  ref,
  onBlur,
  maxResults = 50,
}: ComboboxProps) {
  const listId = useId();
  const selected = options.find((option) => option.value === value);
  const [query, setQuery] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const listRef = useRef<HTMLUListElement>(null);

  const matches = useMemo(() => {
    const needle = (query ?? "").trim().toLowerCase();
    const found = needle === "" ? options : options.filter((option) => option.label.toLowerCase().includes(needle));
    return found.slice(0, maxResults);
  }, [options, query, maxResults]);

  function choose(option: ComboboxOption) {
    onChange(option.value);
    setQuery(null);
    setOpen(false);
  }

  function moveActive(next: number) {
    const index = Math.max(0, Math.min(next, matches.length - 1));
    setActiveIndex(index);
    listRef.current?.children[index]?.scrollIntoView({ block: "nearest" });
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      if (!open) {
        setOpen(true);
        setActiveIndex(0);
      } else {
        moveActive(activeIndex + 1);
      }
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      moveActive(activeIndex - 1);
    } else if (event.key === "Enter" && open) {
      // Picking an option must not submit the surrounding form.
      event.preventDefault();
      const option = matches[activeIndex];
      if (option) choose(option);
    } else if (event.key === "Escape" && open) {
      event.preventDefault();
      setOpen(false);
      setQuery(null);
    }
  }

  const activeId = open && matches[activeIndex] ? `${listId}-${activeIndex}` : undefined;

  return (
    <div className="relative">
      <input
        ref={ref}
        id={id}
        type="text"
        role="combobox"
        aria-expanded={open}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={activeId}
        aria-invalid={invalid}
        aria-describedby={describedBy}
        autoComplete="off"
        placeholder={placeholder}
        value={query ?? selected?.label ?? ""}
        onChange={(event) => {
          setQuery(event.target.value);
          setOpen(true);
          setActiveIndex(0);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => {
          setOpen(false);
          setQuery(null);
          onBlur?.();
        }}
        onKeyDown={handleKeyDown}
        className={cn(
          "h-control w-full rounded-control border border-input bg-card pr-10 pl-4 text-base text-foreground shadow-xs outline-none placeholder:text-placeholder",
          "focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20",
        )}
      />
      <ChevronDownIcon aria-hidden="true" className="pointer-events-none absolute top-1/2 right-4 size-4 -translate-y-1/2 text-gray-700" />
      <ul
        ref={listRef}
        id={listId}
        role="listbox"
        aria-label="Matches"
        hidden={!open}
        className="absolute z-50 mt-1 max-h-64 w-full overflow-y-auto rounded-xl border border-border bg-popover p-1 shadow-md"
      >
        {matches.map((option, index) => (
          // Keyboard users choose options from the input, via aria-activedescendant, as the combobox pattern specifies.
          // eslint-disable-next-line jsx-a11y/click-events-have-key-events
          <li
            key={option.value}
            id={`${listId}-${index}`}
            role="option"
            aria-selected={option.value === value}
            // Mouse down keeps focus in the input, so blur does not close the list before the click lands.
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => choose(option)}
            className={cn(
              "flex min-h-10 cursor-pointer items-center justify-between gap-2 rounded-lg px-3 text-sm text-foreground",
              index === activeIndex && "bg-accent",
            )}
          >
            {option.label}
            {option.value === value ? <CheckIcon aria-hidden="true" className="size-4" /> : null}
          </li>
        ))}
        {matches.length === 0 ? <li className="px-3 py-2 text-sm text-muted-foreground">No matches</li> : null}
      </ul>
      <span role="status" aria-live="polite" className="sr-only">
        {open && query !== null ? `${matches.length === 0 ? "No" : matches.length} ${matches.length === 1 ? "match" : "matches"}` : ""}
      </span>
    </div>
  );
}
