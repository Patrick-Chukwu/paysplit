const KOBO_PER_NAIRA = 100n;

const wholeNairaFormatter = new Intl.NumberFormat("en-NG", {
  style: "currency",
  currency: "NGN",
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

const nairaWithKoboFormatter = new Intl.NumberFormat("en-NG", {
  style: "currency",
  currency: "NGN",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/**
 * Formats an integer amount of kobo as naira, for example 85000000 as
 * "₦850,000" and 123450 as "₦1,234.50". Kobo are shown only when the amount
 * is not a whole number of naira, which matches the designs.
 */
export function formatKobo(kobo: number): string {
  if (!Number.isSafeInteger(kobo)) {
    throw new RangeError(`formatKobo expects a safe integer, got ${kobo}`);
  }
  const amount = BigInt(kobo);
  const sign = amount < 0n ? "-" : "";
  const absolute = amount < 0n ? -amount : amount;
  const naira = absolute / KOBO_PER_NAIRA;
  const remainder = absolute % KOBO_PER_NAIRA;

  // Intl formats a decimal string exactly, so the amount never becomes a float.
  if (remainder === 0n) {
    return wholeNairaFormatter.format(`${sign}${naira}` as Intl.StringNumericLiteral);
  }
  const koboDigits = remainder.toString().padStart(2, "0");
  return nairaWithKoboFormatter.format(`${sign}${naira}.${koboDigits}` as Intl.StringNumericLiteral);
}

export type ParseNairaFailure = "empty" | "invalid" | "negative" | "too-many-decimals" | "too-large";

export type ParseNairaResult = { ok: true; kobo: number } | { ok: false; reason: ParseNairaFailure };

const NAIRA_PATTERN = /^(?<whole>\d+|\d{1,3}(?:,\d{3})+)?(?:\.(?<fraction>\d*))?$/;

/**
 * Parses an amount typed in naira, such as "1,000.5" or "₦850000", into
 * integer kobo. The conversion uses string and BigInt arithmetic so that
 * values like "0.29" do not pick up floating-point error.
 */
export function parseNairaToKobo(input: string): ParseNairaResult {
  const trimmed = input.trim().replace(/^(?:₦|NGN)\s*/i, "");
  if (trimmed === "") {
    return { ok: false, reason: "empty" };
  }
  if (trimmed.startsWith("-")) {
    return { ok: false, reason: "negative" };
  }

  const match = NAIRA_PATTERN.exec(trimmed);
  const whole = match?.groups?.whole ?? "";
  const fraction = match?.groups?.fraction ?? "";
  if (!match || (whole === "" && fraction === "")) {
    return { ok: false, reason: "invalid" };
  }
  if (fraction.length > 2) {
    return { ok: false, reason: "too-many-decimals" };
  }

  const nairaPart = BigInt(whole.replaceAll(",", "") || "0");
  const koboPart = BigInt(fraction.padEnd(2, "0"));
  const kobo = nairaPart * KOBO_PER_NAIRA + koboPart;
  if (kobo > BigInt(Number.MAX_SAFE_INTEGER)) {
    return { ok: false, reason: "too-large" };
  }
  return { ok: true, kobo: Number(kobo) };
}
