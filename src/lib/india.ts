import { z } from "zod";

/** Coordinates inside a box around India. */
export const pointInIndia = z.object({
  latitude: z.number().min(6).max(38),
  longitude: z.number().min(68).max(98),
});
