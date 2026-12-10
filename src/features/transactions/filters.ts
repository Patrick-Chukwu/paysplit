/*
 * Transaction list filters, kept in the URL so they survive reloads, the back
 * button and sharing. Values come from the spec's query parameters for
 * GET /transactions; anything invalid in the URL falls back to the default
 * instead of being sent to the API.
 */

export const TRANSACTION_TYPES = ["all", "wallet", "beneficiary", "salary"] as const;
export const TRANSACTION_DIRECTIONS = ["all", "in", "out"] as const;
export const TRANSACTION_STATUSES = ["pending", "success", "failed", "reversed"] as const;
export const PAGE_SIZES = [10, 20, 50] as const;

export type TransactionType = (typeof TRANSACTION_TYPES)[number];
export type TransactionDirection = (typeof TRANSACTION_DIRECTIONS)[number];
export type TransactionStatus = (typeof TRANSACTION_STATUSES)[number];

export type TransactionFilters = {
  type: TransactionType;
  direction: TransactionDirection;
  /** Empty means every status. */
  status: TransactionStatus | "";
  /** YYYY-MM-DD in Lagos time, or empty. */
  from: string;
  to: string;
  search: string;
  page: number;
  limit: number;
};

export const DEFAULT_FILTERS: TransactionFilters = {
  type: "all",
  direction: "all",
  status: "",
  from: "",
  to: "",
  search: "",
  page: 1,
  limit: 10,
};

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

function oneOf<T extends string>(allowed: readonly T[], value: string | null, fallback: T): T {
  return value !== null && (allowed as readonly string[]).includes(value) ? (value as T) : fallback;
}

function isRealDate(value: string): boolean {
  if (!ISO_DATE.test(value)) return false;
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}

/** Reads filters from the URL, replacing anything missing or invalid with its default. */
export function parseFilters(params: URLSearchParams): TransactionFilters {
  const page = Number(params.get("page"));
  const limit = Number(params.get("limit"));
  let from = params.get("from") ?? "";
  let to = params.get("to") ?? "";
  if (!isRealDate(from)) from = "";
  if (!isRealDate(to)) to = "";
  // A reversed range is read the way the user meant it.
  if (from && to && from > to) [from, to] = [to, from];

  return {
    type: oneOf(TRANSACTION_TYPES, params.get("type"), DEFAULT_FILTERS.type),
    direction: oneOf(TRANSACTION_DIRECTIONS, params.get("direction"), DEFAULT_FILTERS.direction),
    status: oneOf<TransactionStatus | "">(TRANSACTION_STATUSES, params.get("status"), ""),
    from,
    to,
    search: (params.get("search") ?? "").trim().slice(0, 100),
    page: Number.isInteger(page) && page >= 1 ? page : DEFAULT_FILTERS.page,
    limit: (PAGE_SIZES as readonly number[]).includes(limit) ? limit : DEFAULT_FILTERS.limit,
  };
}

/** Writes filters to a query string, leaving out defaults so URLs stay short. */
export function serializeFilters(filters: TransactionFilters): string {
  const params = new URLSearchParams();
  (Object.keys(DEFAULT_FILTERS) as (keyof TransactionFilters)[]).forEach((key) => {
    const value = filters[key];
    if (value !== DEFAULT_FILTERS[key] && value !== "") {
      params.set(key, String(value));
    }
  });
  return params.toString();
}

/**
 * Applies a change and returns to the first page, since a new filter makes
 * the old page number meaningless. Changing only the page keeps the rest.
 */
export function updateFilters(current: TransactionFilters, change: Partial<TransactionFilters>): TransactionFilters {
  const onlyPage = Object.keys(change).every((key) => key === "page");
  return { ...current, ...change, page: onlyPage ? (change.page ?? current.page) : 1 };
}

/**
 * The filters as API query values, without empty ones or paging. GET
 * /transactions/export takes exactly these, as the spec describes.
 */
export function toFilterQuery(filters: TransactionFilters): Record<string, string> {
  const query: Record<string, string> = {};
  if (filters.type !== "all") query.type = filters.type;
  if (filters.direction !== "all") query.direction = filters.direction;
  if (filters.status) query.status = filters.status;
  if (filters.from) query.from = filters.from;
  if (filters.to) query.to = filters.to;
  if (filters.search) query.search = filters.search;
  return query;
}

/** The query for GET /transactions: the filters plus the page. */
export function toListQuery(filters: TransactionFilters): Record<string, string | number> {
  return { ...toFilterQuery(filters), page: filters.page, limit: filters.limit };
}

/** Whether any filter other than paging is set, to choose between "no results" and "no transactions yet". */
export function hasActiveFilters(filters: TransactionFilters): boolean {
  return Boolean(filters.type !== "all" || filters.direction !== "all" || filters.status || filters.from || filters.to || filters.search);
}
