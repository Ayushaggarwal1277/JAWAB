export type Service = "ac_repair" | "electrician" | "plumber";

export type RepairRequest = {
  service: Service;
  area: string;
  /** Left out when the person shared their location instead. */
  pincode?: string;
  when: string;
  budget: number | null;
  notes: string;
  language: string;
};

export type ParseResult =
  | { ok: true; request: RepairRequest }
  | { ok: false; question: string };

/** "no_info" means someone picked up but gave no usable answer. */
export type CallStatus =
  | "queued"
  | "calling"
  | "answered"
  | "no_info"
  | "no_answer"
  | "busy"
  | "failed";

export type Answers = {
  available: string;
  earliest_time: string;
  visit_charge: string;
  price_estimate: string;
  price_note: string;
};

export type CallRecord = {
  placeId: string;
  status: CallStatus;
  attemptId?: string;
  startedAt?: number;
  answers?: Answers;
  transcript?: { role: "agent" | "user"; en_text: string }[];
  failure?: string;
};

/** Who is rung: nobody, the visitor's own phone in place of a shop, or the shops themselves. */
export type CallMode = "simulate" | "demo" | "live";

/** The shop Jawab suggests, and why. */
export type ShopPick = {
  placeId: string;
  /** False when no shop's answer really met the request, so this is only the closest. */
  fits: boolean;
  reason: string;
  language: string;
};

export type Job = {
  id: string;
  request: RepairRequest;
  mode: CallMode;
  calls: CallRecord[];
  queue: string[];
  /** How many shops the person wants answers from. */
  wanted: number;
  /** Why no more calls will be made, if calling was cut short. */
  stopped?: string;
  pick?: ShopPick;
};

export type Point = { latitude: number; longitude: number };

export type Shop = {
  placeId: string;
  name: string;
  phone: string;
  rating: number | null;
  reviews: number;
  distanceKm: number;
  address: string;
};
