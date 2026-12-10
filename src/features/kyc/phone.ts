/**
 * Mobile number rules for the countries GET /kyc/countries returns. Each
 * pattern describes the national number without the trunk "0" or the
 * country code. The API validates as well; this catches typos before a
 * round trip and gives a specific message.
 */
type PhoneRule = { dialCode: string; pattern: RegExp; example: string };

const PHONE_RULES: Record<string, PhoneRule> = {
  // 070, 080, 081, 090 and 091 ranges, 10 digits after the 0.
  NG: { dialCode: "234", pattern: /^[789][01]\d{8}$/, example: "803 456 7890" },
  GH: { dialCode: "233", pattern: /^[25]\d{8}$/, example: "24 123 4567" },
  KE: { dialCode: "254", pattern: /^[17]\d{8}$/, example: "712 345 678" },
  ZA: { dialCode: "27", pattern: /^[678]\d{8}$/, example: "71 234 5678" },
  GB: { dialCode: "44", pattern: /^7\d{9}$/, example: "7400 123456" },
  // North American numbers: area code and exchange cannot start with 0 or 1.
  US: { dialCode: "1", pattern: /^[2-9]\d{2}[2-9]\d{6}$/, example: "201 555 0123" },
};

export type PhoneValidation = { ok: true; e164: string } | { ok: false; message: string };

/** The country's dial code with its plus, such as "+234", or undefined for a country without a rule. */
export function dialCodeFor(countryCode: string): string | undefined {
  const rule = PHONE_RULES[countryCode];
  return rule ? `+${rule.dialCode}` : undefined;
}

/** An example number for the country, for placeholders and error messages. */
export function phoneExample(countryCode: string): string | undefined {
  return PHONE_RULES[countryCode]?.example;
}

/**
 * Checks a mobile number typed for a country and returns it in E.164 form,
 * such as "+2348034567890". Accepts spaces, dashes, brackets, a leading 0,
 * or the number already starting with + and the country code.
 */
export function validatePhoneNumber(countryCode: string, input: string): PhoneValidation {
  const rule = PHONE_RULES[countryCode];
  const trimmed = input.trim();
  if (trimmed === "") {
    return { ok: false, message: "Enter your mobile phone number." };
  }
  if (/[^\d\s()+.-]/.test(trimmed)) {
    return { ok: false, message: "Use digits only, with spaces or dashes if you like." };
  }

  let digits = trimmed.replace(/\D/g, "");
  if (!rule) {
    // No local rule for this country: accept any plausible international length.
    return digits.length >= 6 && digits.length <= 15
      ? { ok: true, e164: `+${digits}` }
      : { ok: false, message: "Enter a valid mobile phone number." };
  }

  if (trimmed.startsWith("+") || (digits.startsWith(rule.dialCode) && digits.length > rule.dialCode.length + 8)) {
    if (!digits.startsWith(rule.dialCode)) {
      return { ok: false, message: `This number is not from the country you chose. Numbers there start with +${rule.dialCode}.` };
    }
    digits = digits.slice(rule.dialCode.length);
  }
  if (rule.dialCode !== "1" && digits.startsWith("0")) {
    digits = digits.slice(1);
  }

  if (!rule.pattern.test(digits)) {
    return { ok: false, message: `Enter a valid mobile number, like ${rule.example}.` };
  }
  return { ok: true, e164: `+${rule.dialCode}${digits}` };
}

/**
 * A stored E.164 number in the national form the phone input shows beside
 * its dial code, such as "+2348034567890" as "8034567890". Numbers from
 * another country, or for a country without a rule, come back unchanged.
 */
export function toNationalNumber(countryCode: string, e164: string): string {
  const prefix = dialCodeFor(countryCode);
  return prefix && e164.startsWith(prefix) ? e164.slice(prefix.length) : e164;
}
