import { plainDigits } from "./pincode";

/**
 * An Indian mobile number as "+919876543210", however it was typed. Null for anything else.
 * Bengaluru (80) and Ahmedabad (79) landlines look like mobiles, except that 2 or 4 comes next.
 */
export function indianMobile(typed: string): string | null {
  const digits = plainDigits(typed).replace(/[\s()+-]/g, "");
  const match = digits.match(/^(?:91|0)?(?!(?:79|80)[24])([6-9]\d{9})$/);
  return match && `+91${match[1]}`;
}
