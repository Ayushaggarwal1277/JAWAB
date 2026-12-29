import type { CallStatus, RepairRequest, Service } from "./types";

const NOT_GIVEN = "Not given";
const BLANKS = new Set(["", "na", "n/a", "none", "unknown", "unclear"]);

const SERVICE_NAMES: Record<Service, string> = {
  ac_repair: "AC repair",
  electrician: "Electrician",
  plumber: "Plumber",
};

export const STATUS: Record<CallStatus, string> = {
  queued: "Waiting",
  calling: "Calling now…",
  answered: "Answered",
  no_info: "No clear answer",
  no_answer: "No answer",
  busy: "Line busy",
  failed: "Couldn't call",
};

export const isGiven = (value = "") => !BLANKS.has(value.trim().toLowerCase());

const SPOKEN_LANGUAGES = ["bn", "en", "gu", "hi", "kn", "ml", "mr", "od", "pa", "ta", "te"];

/** Whether Bulbul can read this language aloud. */
export const canSpeak = (language: string) => SPOKEN_LANGUAGES.some((code) => language === `${code}-IN`);

export function formatAnswer(value = ""): string {
  return isGiven(value) ? sentenceCase(value.trim()) : NOT_GIVEN;
}

/** Shops' prices often arrive as bare numbers, such as "300" or "600-800". */
export function formatPrice(value = ""): string {
  const range = value.trim().match(/^(\d[\d,]*)(?:\s*[-–]\s*(\d[\d,]*))?$/);
  if (!range) return formatAnswer(value);
  return range[2] ? `₹${range[1]} to ₹${range[2]}` : `₹${range[1]}`;
}

/** What a shop asked for before coming down, when the agent noted it, as in "first said 300". */
export function firstAsked(note = ""): string {
  const price = note.trim().match(/^first (?:said|asked)(?: for)?\s+(?:₹|rs\.?\s|rupees\s)?\s*(\d[\d,]*)\.?$/i)?.[1];
  return price ? `₹${price}` : "";
}

const sentenceCase = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/** The area with its PIN code, for reading and searching. */
export const fullArea = ({ area, pincode }: Pick<RepairRequest, "area" | "pincode">) =>
  pincode && !area.includes(pincode) ? `${area}, ${pincode}` : area;

export type SlipRow = { label: string; value: string; given: boolean };

export function slipRows(request: RepairRequest): SlipRow[] {
  const budget =
    request.budget === null ? "" : `Up to ₹${request.budget.toLocaleString("en-IN")}`;
  return [
    ["Service", SERVICE_NAMES[request.service]],
    ["Area", fullArea(request)],
    ["When", sentenceCase(request.when)],
    ["Budget", budget],
    ["Problem", sentenceCase(request.notes)],
  ].map(([label, raw]) => {
    const value = formatAnswer(raw);
    return { label, value, given: value !== NOT_GIVEN };
  });
}
