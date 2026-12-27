import { z } from "zod";
import { callMode, dispatcher } from "@/lib/calls";
import { MAX_ATTEMPTS } from "@/lib/progress";
import { repairRequest } from "@/lib/schema";
import { matchesSecret } from "@/lib/secret";
import { store } from "@/lib/store";

const placeId = z.string().regex(/^[\w-]{1,300}$/);
const body = z.object({
  request: repairRequest,
  picks: z.array(placeId).min(1).max(MAX_ATTEMPTS),
  backups: z.array(placeId).max(20),
  passcode: z.string().max(200).optional(),
});

/** Starts calling the picked shops. Backups are only called if a picked shop can't be reached. */
export async function POST(request: Request) {
  const parsed = body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return Response.json({ error: "Pick between 1 and 6 shops to call." }, { status: 400 });
  }
  const { request: repair, passcode = "" } = parsed.data;
  const picks = [...new Set(parsed.data.picks)];
  const mode = callMode();
  if (mode === "live" && !matchesSecret(passcode, process.env.LIVE_PASSCODE)) {
    return Response.json({ error: "That passcode isn't right. No calls were made." }, { status: 403 });
  }
  try {
    const { id } = await store().createJob(repair, [...picks, ...parsed.data.backups], mode, picks.length);
    await dispatcher().advance(id);
    return Response.json({ job: await store().getJob(id) });
  } catch (error) {
    console.error("job failed to start", error);
    return Response.json(
      { error: "I couldn't start the calls just now. Please try again." },
      { status: 502 },
    );
  }
}
