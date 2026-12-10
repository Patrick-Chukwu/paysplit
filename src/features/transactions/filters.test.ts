import { describe, expect, it } from "vitest";
import { DEFAULT_FILTERS, hasActiveFilters, parseFilters, serializeFilters, toFilterQuery, toListQuery, updateFilters } from "./filters";

const parse = (query: string) => parseFilters(new URLSearchParams(query));

describe("parseFilters", () => {
  it("uses the defaults for an empty URL", () => {
    expect(parse("")).toEqual(DEFAULT_FILTERS);
  });

  it("reads valid values", () => {
    expect(parse("type=wallet&direction=out&status=failed&from=2026-11-01&to=2026-11-30&search=rent&page=3&limit=20")).toEqual({
      type: "wallet",
      direction: "out",
      status: "failed",
      from: "2026-11-01",
      to: "2026-11-30",
      search: "rent",
      page: 3,
      limit: 20,
    });
  });

  it.each([
    ["type=admin", { type: "all" }],
    ["direction=sideways", { direction: "all" }],
    ["status=approved", { status: "" }],
    ["page=0", { page: 1 }],
    ["page=-2", { page: 1 }],
    ["page=1.5", { page: 1 }],
    ["page=abc", { page: 1 }],
    ["limit=1000", { limit: 10 }],
    ["from=2026-02-31", { from: "" }],
    ["from=yesterday", { from: "" }],
  ])("replaces the invalid %j with the default", (query, expected) => {
    expect(parse(query)).toMatchObject(expected);
  });

  it("swaps a reversed date range", () => {
    expect(parse("from=2026-12-10&to=2026-12-01")).toMatchObject({ from: "2026-12-01", to: "2026-12-10" });
  });

  it("trims the search and caps its length", () => {
    expect(parse("search=%20%20rent%20%20").search).toBe("rent");
    expect(parse(`search=${"x".repeat(150)}`).search).toHaveLength(100);
  });
});

describe("serializeFilters", () => {
  it("leaves out defaults so the URL stays short", () => {
    expect(serializeFilters(DEFAULT_FILTERS)).toBe("");
    expect(serializeFilters({ ...DEFAULT_FILTERS, type: "salary", page: 2 })).toBe("type=salary&page=2");
  });

  it("round-trips through the URL", () => {
    const filters = parse("type=beneficiary&status=pending&from=2026-12-01&search=funke&page=4&limit=50");
    expect(parse(serializeFilters(filters))).toEqual(filters);
  });
});

describe("updateFilters", () => {
  const onPageThree = { ...DEFAULT_FILTERS, type: "wallet" as const, page: 3 };

  it("returns to page 1 when a filter changes", () => {
    expect(updateFilters(onPageThree, { status: "failed" })).toMatchObject({ status: "failed", type: "wallet", page: 1 });
    expect(updateFilters(onPageThree, { search: "rent" }).page).toBe(1);
  });

  it("keeps the other filters when only the page changes", () => {
    expect(updateFilters(onPageThree, { page: 4 })).toEqual({ ...onPageThree, page: 4 });
  });
});

describe("API queries", () => {
  it("sends only set filters, plus paging for the list", () => {
    const filters = { ...DEFAULT_FILTERS, direction: "in" as const, from: "2026-12-01", page: 2 };
    expect(toFilterQuery(filters)).toEqual({ direction: "in", from: "2026-12-01" });
    expect(toListQuery(filters)).toEqual({ direction: "in", from: "2026-12-01", page: 2, limit: 10 });
  });

  it("knows when any filter is active", () => {
    expect(hasActiveFilters(DEFAULT_FILTERS)).toBe(false);
    expect(hasActiveFilters({ ...DEFAULT_FILTERS, page: 5 })).toBe(false);
    expect(hasActiveFilters({ ...DEFAULT_FILTERS, search: "x" })).toBe(true);
  });
});
