const LAGOS_TIME_ZONE = "Africa/Lagos";

const dateFormatter = new Intl.DateTimeFormat("en-US", {
  timeZone: LAGOS_TIME_ZONE,
  month: "short",
  day: "numeric",
  year: "numeric",
});

const timeFormatter = new Intl.DateTimeFormat("en-US", {
  timeZone: LAGOS_TIME_ZONE,
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
});

const calendarDateFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: LAGOS_TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

function toDate(value: Date | string): Date {
  const date = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) {
    throw new RangeError(`Invalid date: ${String(value)}`);
  }
  return date;
}

/** Formats a date in Lagos time as "Nov 21, 2025". */
export function formatDate(value: Date | string): string {
  return dateFormatter.format(toDate(value));
}

/** Formats a date and time in Lagos time as "Nov 21, 2025 | 12:00PM", as in the designs. */
export function formatDateTime(value: Date | string): string {
  const date = toDate(value);
  const parts = timeFormatter.formatToParts(date);
  const part = (type: Intl.DateTimeFormatPartTypes) => parts.find((p) => p.type === type)?.value ?? "";
  return `${dateFormatter.format(date)} | ${part("hour")}:${part("minute")}${part("dayPeriod")}`;
}

function lagosCalendarDate(date: Date): { year: number; month: number; day: number } {
  // en-CA formats as YYYY-MM-DD, which splits cleanly into numbers.
  const [year, month, day] = calendarDateFormatter.format(date).split("-").map(Number);
  return { year, month, day };
}

/** The calendar date in Lagos as YYYY-MM-DD, the format the API's date filters take. */
export function toLagosDateString(value: Date | string): string {
  const { year, month, day } = lagosCalendarDate(toDate(value));
  return toIsoDate(year, month, day);
}

/** Formats a YYYY-MM-DD calendar date, as the API returns paydays, as "Dec 28, 2026". */
export function formatCalendarDate(isoDate: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate);
  if (!match) {
    throw new RangeError(`Expected a YYYY-MM-DD date, got ${isoDate}`);
  }
  // Noon UTC is the same calendar day in Lagos, whatever the time zone.
  return formatDate(new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]), 12)));
}

function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

function toIsoDate(year: number, month: number, day: number): string {
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

/**
 * Returns the next payday on or after `today`, as a YYYY-MM-DD date in Lagos
 * time. A payday later than the month's last day falls on that last day, so a
 * payday of 31 is 28 February, or 29 February in a leap year.
 */
export function nextPayday(paydayDay: number, today: Date): string {
  if (!Number.isInteger(paydayDay) || paydayDay < 1 || paydayDay > 31) {
    throw new RangeError(`paydayDay must be an integer from 1 to 31, got ${paydayDay}`);
  }
  const { year, month, day } = lagosCalendarDate(toDate(today));

  const thisMonthPayday = Math.min(paydayDay, daysInMonth(year, month));
  if (day <= thisMonthPayday) {
    return toIsoDate(year, month, thisMonthPayday);
  }

  const nextYear = month === 12 ? year + 1 : year;
  const nextMonth = month === 12 ? 1 : month + 1;
  return toIsoDate(nextYear, nextMonth, Math.min(paydayDay, daysInMonth(nextYear, nextMonth)));
}
