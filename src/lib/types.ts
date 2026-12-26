export type Service = "ac_repair" | "electrician" | "plumber";

export type RepairRequest = {
  service: Service;
  area: string;
  when: string;
  budget: number | null;
  notes: string;
  language: string;
};

export type ParseResult =
  | { ok: true; request: RepairRequest }
  | { ok: false; question: string };
