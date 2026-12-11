export const DEFAULT_COUNTRY_CODE = "+91";
export const MAX_LOCAL_PHONE_DIGITS = 10;

/**
 * Formats a phone input string:
 * - Auto-fills `+91 ` when digits are entered without a country code
 * - Limits the local number after the country code to 10 digits
 * - Handles pasted `0XXXXXXXXXX` or `91XXXXXXXXXX` cleanly
 */
export function formatPhoneInput(raw: string): string {
  const trimmed = raw.trimStart();
  if (!trimmed) return "";

  if (trimmed.startsWith("+")) {
    // Allow user to backspace down to just "+" or "+9" / "+91"
    const afterPlus = trimmed.slice(1);
    const spaceIdx = afterPlus.search(/[\s-]/);

    let ccDigits = "";
    let localRaw = "";

    if (spaceIdx !== -1) {
      ccDigits = afterPlus.slice(0, spaceIdx).replace(/\D/g, "").slice(0, 3);
      localRaw = afterPlus.slice(spaceIdx + 1);
    } else {
      const allDigits = afterPlus.replace(/\D/g, "");
      if (allDigits.startsWith("91") && allDigits.length > 2) {
        ccDigits = "91";
        localRaw = allDigits.slice(2);
      } else if (allDigits.length <= 3) {
        return `+${allDigits}`;
      } else {
        // Default split: 2-digit country code + local digits
        ccDigits = allDigits.slice(0, 2);
        localRaw = allDigits.slice(2);
      }
    }

    if (!ccDigits) return "+";
    const localDigits = localRaw.replace(/\D/g, "").slice(0, MAX_LOCAL_PHONE_DIGITS);
    return localDigits.length > 0 || spaceIdx !== -1
      ? `+${ccDigits} ${localDigits}`
      : `+${ccDigits}`;
  }

  // No "+" entered: auto-fill Indian country code (+91)
  let digits = trimmed.replace(/\D/g, "");
  if (!digits) return "";

  if (digits.length === 11 && digits.startsWith("0")) {
    digits = digits.slice(1);
  } else if (digits.length === 12 && digits.startsWith("91")) {
    digits = digits.slice(2);
  }

  const localDigits = digits.slice(0, MAX_LOCAL_PHONE_DIGITS);
  return `${DEFAULT_COUNTRY_CODE} ${localDigits}`;
}

/**
 * Validates that a phone number has an optional `+<cc>` country code
 * and exactly 10 local digits.
 */
export function isValidStorePhone(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return false;
  return /^(?:\+[1-9]\d{0,2}[\s-]?)?(?:\d[\s-]?){10}$/.test(trimmed);
}
