import { createHash, timingSafeEqual } from "node:crypto";

const digest = (text: string) => createHash("sha256").update(text).digest();

/** False when no secret is set, so a missing setting never lets anyone in. */
export const matchesSecret = (given: string, secret = "") =>
  secret !== "" && timingSafeEqual(digest(given), digest(secret));
