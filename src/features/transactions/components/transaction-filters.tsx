"use client";

import { SearchIcon, XIcon } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useDebouncedValue } from "@/lib/use-debounced-value";
import { DEFAULT_FILTERS, hasActiveFilters, type TransactionFilters } from "../filters";

const SEARCH_DELAY_MS = 350;
const ALL_STATUSES = "any";

const TYPE_TABS = [
  { value: "all", label: "All" },
  { value: "wallet", label: "Wallets" },
  { value: "beneficiary", label: "Beneficiaries" },
  { value: "salary", label: "Salary" },
] as const;

const triggerClass = "h-11 w-full rounded-xl bg-card px-3 text-sm";

/**
 * The filters above the transaction list. Search waits until typing pauses
 * before it updates the URL; every other control applies at once.
 */
export function TransactionFiltersBar({
  filters,
  onChange,
}: {
  filters: TransactionFilters;
  onChange: (change: Partial<TransactionFilters>) => void;
}) {
  const [search, setSearch] = useState(filters.search);
  const debouncedSearch = useDebouncedValue(search, SEARCH_DELAY_MS);

  useEffect(() => {
    if (debouncedSearch.trim() !== filters.search) {
      onChange({ search: debouncedSearch.trim() });
    }
    // Only a settled search should write to the URL; the filters it reads are the latest.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearch]);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div role="group" aria-label="Transaction type" className="flex gap-1 rounded-xl bg-muted p-1">
          {TYPE_TABS.map((tab) => (
            <button
              key={tab.value}
              type="button"
              aria-pressed={filters.type === tab.value}
              onClick={() => onChange({ type: tab.value })}
              className="min-h-9 rounded-lg px-3 text-sm text-gray-800 outline-none focus-visible:ring-3 focus-visible:ring-ring aria-pressed:bg-card aria-pressed:font-semibold aria-pressed:text-foreground"
            >
              {tab.label}
            </button>
          ))}
        </div>
        <div className="relative w-full sm:w-72">
          <Label htmlFor="transaction-search" className="sr-only">
            Search transactions
          </Label>
          <SearchIcon aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-gray-700" />
          <Input
            id="transaction-search"
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search reference, destination or note"
            className="h-11 pl-9"
          />
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[repeat(4,minmax(0,1fr))_auto]">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="transaction-direction" className="text-sm">
            Direction
          </Label>
          <Select value={filters.direction} onValueChange={(value) => onChange({ direction: value as TransactionFilters["direction"] })}>
            <SelectTrigger id="transaction-direction" className={triggerClass}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Money in and out</SelectItem>
              <SelectItem value="in">Money in</SelectItem>
              <SelectItem value="out">Money out</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="transaction-status" className="text-sm">
            Status
          </Label>
          <Select
            value={filters.status || ALL_STATUSES}
            onValueChange={(value) => onChange({ status: value === ALL_STATUSES ? "" : (value as TransactionFilters["status"]) })}
          >
            <SelectTrigger id="transaction-status" className={triggerClass}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL_STATUSES}>Any status</SelectItem>
              <SelectItem value="success">Successful</SelectItem>
              <SelectItem value="pending">Pending</SelectItem>
              <SelectItem value="failed">Failed</SelectItem>
              <SelectItem value="reversed">Reversed</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="transaction-from" className="text-sm">
            From
          </Label>
          <Input id="transaction-from" type="date" value={filters.from} max={filters.to || undefined} onChange={(event) => onChange({ from: event.target.value })} className="h-11" />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="transaction-to" className="text-sm">
            To
          </Label>
          <Input id="transaction-to" type="date" value={filters.to} min={filters.from || undefined} onChange={(event) => onChange({ to: event.target.value })} className="h-11" />
        </div>
        {hasActiveFilters(filters) ? (
          <Button
            variant="ghost"
            className="h-11 self-end"
            onClick={() => {
              setSearch("");
              onChange({ ...DEFAULT_FILTERS, limit: filters.limit });
            }}
          >
            <XIcon aria-hidden="true" />
            Clear filters
          </Button>
        ) : null}
      </div>
    </div>
  );
}
