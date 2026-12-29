import { z } from "zod";
import { dispatcher, mayCall } from "@/lib/calls";
import { overPhoneLimit, overVisitorLimit, PER_PHONE } from "@/lib/limits";
import { indianMobile } from "@/lib/phone";
import { MAX_ATTEMPTS } from "@/lib/progress";
import { repairRequest } from "@/lib/schema";
import { store } from "@/lib/store";

const placeId = z.string().regex(/^[\w-]{1,300}$/);
const body = z.object({
  request: repairRequest,
  picks: z.array(placeId).min(1).max(MAX_ATTEMPTS),
  backups: z.array(placeId).max(20),
  mode: z.enum(["simulate", "demo", "live"]).default("simulate"),
  passcode: z.string().trim().max(200).default(""),
  phone: z.string().max(40).default(""),
  ownPhone: z.boolean().default(false),
});

const refuse = (error: string, status: number) => Response.json({ error }, { status });

/**
 * Starts calling the picked shops. Backups are only called if a picked shop can't be reached.
 * In demo mode the visitor's own phone rings once instead, and its number is never saved.
 */
export async function POST(request: Request) {
  const parsed = body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return Response.json({ error: "Pick between 1 and 6 shops to call." }, { status: 400 });
  }
  const { request: repair, mode, passcode } = parsed.data;
  const picks = [...new Set(parsed.data.picks)];
  try {
    const refusal = await overVisitorLimit(request, "jobs");
    if (refusal) return refusal;
    if (!mayCall(mode, passcode)) return refuse("That passcode isn't right. No calls were made.", 403);
    let phone: string | undefined;
    if (mode === "demo") {
      phone = indianMobile(parsed.data.phone) ?? undefined;
      if (!phone) return refuse("Type your 10-digit Indian mobile number.", 400);
      if (!parsed.data.ownPhone) return refuse("Tick the box to say it's your own number.", 400);
      if (await overPhoneLimit(phone)) {
        return refuse(`Jawab rings a phone up to ${PER_PHONE} times a day. Please try again tomorrow.`, 429);
      }
    }
    const { id } = phone
      ? await store().createJob(repair, picks.slice(0, 1), mode)
      : await store().createJob(repair, [...picks, ...parsed.data.backups], mode, picks.length);
    await dispatcher().advance(id, phone);
    return Response.json({ job: await store().getJob(id) });
  } catch (error) {
    console.error("job failed to start", error);
    return Response.json(
      { error: "I couldn't start the calls just now. Please try again." },
      { status: 502 },
    );
  }
}
