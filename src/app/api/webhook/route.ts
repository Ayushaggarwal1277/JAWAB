import { z } from "zod";
import { dispatcher } from "@/lib/calls";
import type { CallResult } from "@/lib/dispatch";
import { matchesSecret } from "@/lib/secret";
import { store } from "@/lib/store";

/** Any answer as text. Missing or odd values become "", which is shown as "Not given". */
const answer = z
  .unknown()
  .transform((value) =>
    typeof value === "string" || typeof value === "number" || typeof value === "boolean"
      ? String(value).slice(0, 300)
      : "",
  )
  .prefault("");

const body = z.object({
  attempt_id: z.string(),
  connectivity_status: z.string().nullish(),
  failure_reason: z.string().nullish(),
  output_agent_variables: z
    .object({
      available: answer,
      earliest_time: answer,
      visit_charge: answer,
      price_estimate: answer,
      price_note: answer,
    })
    .nullish(),
  interaction_transcript: z
    .array(z.object({ role: z.enum(["agent", "user"]), en_text: z.string() }))
    .nullish(),
  metadata: z.object({ jobId: z.string(), placeId: z.string() }),
});

function toResult(payload: z.infer<typeof body>): CallResult {
  const status = payload.connectivity_status;
  if (status === "connected") {
    return {
      status: "answered",
      ...(payload.output_agent_variables && { answers: payload.output_agent_variables }),
      ...(payload.interaction_transcript && { transcript: payload.interaction_transcript }),
    };
  }
  return { status: status === "busy" || status === "no_answer" ? status : "failed" };
}

/** Sarvam posts here when a call ends. */
export async function POST(request: Request) {
  const token = new URL(request.url).searchParams.get("token") ?? "";
  if (!matchesSecret(token, process.env.WEBHOOK_TOKEN)) {
    return Response.json({ error: "Wrong token" }, { status: 401 });
  }
  const parsed = body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Unreadable result" }, { status: 400 });

  const { jobId, placeId } = parsed.data.metadata;
  const call = (await store().getJob(jobId))?.calls.find((item) => item.placeId === placeId);
  // A very quick result can arrive before the attempt ID has been saved.
  const expected = call && (!call.attemptId || call.attemptId === parsed.data.attempt_id);
  if (expected && call.status !== "queued") await dispatcher().finish(jobId, placeId, toResult(parsed.data));
  return Response.json({ ok: true });
}
