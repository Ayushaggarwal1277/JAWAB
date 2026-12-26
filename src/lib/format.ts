import type { RepairRequest, Service } from "./types";

const NOT_GIVEN = "Not given";
const BLANKS = new Set(["", "na", "n/a", "none", "unknown"]);

const SERVICE_NAMES: Record<Service, string> = {
  ac_repair: "AC repair",
  electrician: "Electrician",
  plumber: "Plumber",
};

export function formatAnswer(value?: string): string {
  const text = value?.trim() ?? "";
  return BLANKS.has(text.toLowerCase()) ? NOT_GIVEN : text;
}

const sentenceCase = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

export type SlipRow = { label: string; value: string; given: boolean };

export function slipRows(request: RepairRequest): SlipRow[] {
  const budget =
    request.budget === null ? "" : `Up to ₹${request.budget.toLocaleString("en-IN")}`;
  return [
    ["Service", SERVICE_NAMES[request.service]],
    ["Area", request.area],
    ["When", sentenceCase(request.when)],
    ["Budget", budget],
    ["Problem", sentenceCase(request.notes)],
  ].map(([label, raw]) => {
    const value = formatAnswer(raw);
    return { label, value, given: value !== NOT_GIVEN };
  });
}
