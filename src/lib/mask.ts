const VISIBLE_DIGITS = 4;

/** Masks all but the last four characters, so "0123456789" becomes "******6789". */
export function maskAccountNumber(accountNumber: string): string {
  const value = accountNumber.trim();
  if (value.length <= VISIBLE_DIGITS) {
    return value;
  }
  return "*".repeat(value.length - VISIBLE_DIGITS) + value.slice(-VISIBLE_DIGITS);
}
