/** Six digits, often written "560 038". The first is never 0, and longer numbers are phone numbers. */
const PINCODE = /(?<!\d)([1-9]\d{2}) ?(\d{3})(?!\d)/;

/** Writes the digits of any Indian script as 0 to 9. */
export const plainDigits = (text: string) =>
  text.replace(/\p{Nd}/gu, (digit) => {
    const last = digit.codePointAt(0)! & 15;
    // Unicode starts the digits of India's own scripts at 6, and the Latin and Arabic ones at 0.
    return String(/[\u0900-\u0dff]/.test(digit) ? last - 6 : last);
  });

/** The PIN code somewhere in a sentence. */
export function findPincode(text: string): string | null {
  const match = plainDigits(text).match(PINCODE);
  return match && match[1] + match[2];
}

/** What was typed in the PIN code box, if it is one PIN code and nothing else. */
export function readPincode(typed: string): string | null {
  const digits = plainDigits(typed).replace(/\s/g, "");
  return /^[1-9]\d{5}$/.test(digits) ? digits : null;
}

export const withoutPincode = (area: string) => area.replace(PINCODE, "").replace(/[\s,-]+$/, "").trim();
