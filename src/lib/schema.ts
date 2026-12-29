import { z } from "zod";

/** Coordinates inside a box around India. */
export const pointInIndia = z.object({
  latitude: z.number().min(6).max(38),
  longitude: z.number().min(68).max(98),
});

export const repairRequest = z.object({
  service: z.enum(["ac_repair", "electrician", "plumber"]),
  area: z.string().trim().min(1).max(200),
  pincode: z.string().regex(/^[1-9]\d{5}$/).optional(),
  when: z.string().max(200),
  budget: z.number().positive().nullable(),
  notes: z.string().max(500),
  language: z.string().max(20),
});
