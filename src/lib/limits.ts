import { createHmac } from "node:crypto";
import { store } from "./store";

/** What one visitor may do in a day, so nobody can use up everyone's share. */
export const PER_VISITOR = {
  parses: 40,
  searches: 15,
  locates: 15,
  transcripts: 20,
  speeches: 20,
  // Every guess at a passcode is one of these too.
  jobs: 15,
  reloads: 20,
};

/** What each of these is called in the message that refuses one more. */
const NAMES: Record<keyof typeof PER_VISITOR, string> = {
  parses: "requests",
  searches: "shop searches",
  locates: "location lookups",
  transcripts: "spoken requests",
  speeches: "spoken answers",
  jobs: "rounds of calls",
  reloads: "reopened requests",
};

/** Demo calls one phone can get in a day, in case someone types in a number that isn't theirs. */
export const PER_PHONE = 3;

/** Who a count belongs to, without saying who that is. */
const hidden = (who: string) => createHmac("sha256", process.env.WEBHOOK_TOKEN ?? "").update(who).digest("hex");

/** Counts one more demo call to this phone, and says if it has already had its share. */
export const overPhoneLimit = async (phone: string) =>
  (await store().countVisitorToday(hidden(phone), "rings")) > PER_PHONE;

/** Homes get a whole block of IPv6 addresses, so only the first half says who is asking. */
function network(address: string): string {
  if (!address.includes(":") || address.includes(".")) return address;
  const [start, end = ""] = address.toLowerCase().split("::");
  const parts = start.split(":").filter(Boolean);
  const last = end.split(":").filter(Boolean);
  const zeros = Array<string>(Math.max(0, 8 - parts.length - last.length)).fill("0");
  return [...parts, ...zeros, ...last]
    .slice(0, 4)
    .map((part) => parseInt(part, 16).toString(16))
    .join(":");
}

/**
 * A refusal if this visitor has had their share for today, otherwise null.
 * Vercel sets `x-forwarded-for` itself, so it can't be faked there. The address isn't stored,
 * only a keyed hash of it that expires.
 */
export async function overVisitorLimit(
  request: Request,
  what: keyof typeof PER_VISITOR,
): Promise<Response | null> {
  const address = request.headers.get("x-forwarded-for")?.split(",")[0].trim();
  if (!address || process.env.NODE_ENV !== "production") return null;
  if ((await store().countVisitorToday(hidden(network(address)), what)) <= PER_VISITOR[what]) return null;
  return Response.json(
    { error: `Your connection has used its ${PER_VISITOR[what]} ${NAMES[what]} for today. You get more after midnight.` },
    { status: 429 },
  );
}
