import { z } from "zod";
import { dispatcher } from "@/lib/calls";
import type { CallResult } from "@/lib/dispatch";
import { isGiven } from "@/lib/format";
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

const SAVE_ATTEMPTS = 3;

const turn = z.object({ role: z.enum(["agent", "user"]), en_text: z.string() });

/** Only the lines that can be shown. An odd line must never cost the shop's answers. */
const transcript = z
  .unknown()
  .transform((value) =>
    (Array.isArray(value) ? value : []).flatMap((line) => turn.safeParse(line).data ?? []).slice(0, 200),
  )
  .prefault([]);

const metadata = z.object({ jobId: z.string(), placeId: z.string() });

// Sarvam's docs show `connectivity_status` and a top-level `metadata`. Single outbound calls
// really arrive with `status` and the metadata inside `webhook_config`. Both are accepted.
const body = z.object({
  attempt_id: z.string(),
  connectivity_status: z.string().nullish(),
  status: z.string().nullish(),
  output_agent_variables: z
    .object({
      available: answer,
      earliest_time: answer,
      visit_charge: answer,
      price_estimate: answer,
      price_note: answer,
    })
    .nullish()
    .catch(null),
  interaction_transcript: transcript,
  metadata: metadata.nullish(),
  webhook_config: z.object({ metadata: metadata.nullish() }).nullish(),
});

function toResult(payload: z.infer<typeof body>): CallResult {
  const status = payload.connectivity_status ?? payload.status;
  if (status === "connected") {
    const answers = payload.output_agent_variables;
    return {
      ...(answers && Object.values(answers).some(isGiven)
        ? { status: "answered", answers }
        : { status: "no_info" }),
      ...(payload.interaction_transcript.length && { transcript: payload.interaction_transcript }),
    };
  }
  return { status: status === "busy" || status === "no_answer" ? status : "failed" };
}

async function save({ jobId, placeId }: z.infer<typeof metadata>, payload: z.infer<typeof body>) {
  const call = (await store().getJob(jobId))?.calls.find((item) => item.placeId === placeId);
  // A very quick result can arrive before the attempt ID has been saved.
  const expected = call && (!call.attemptId || call.attemptId === payload.attempt_id);
  if (expected && call.status !== "queued") await dispatcher().finish(jobId, placeId, toResult(payload));
}

/** Sarvam posts here when a call ends. */
export async function POST(request: Request) {
  const token = new URL(request.url).searchParams.get("token") ?? "";
  if (!matchesSecret(token, process.env.WEBHOOK_TOKEN)) {
    return Response.json({ error: "Wrong token" }, { status: 401 });
  }
  const parsed = body.safeParse(await request.json().catch(() => null));
  const about = parsed.data?.metadata ?? parsed.data?.webhook_config?.metadata;
  if (!parsed.success || !about) {
    // Names of the problem fields only: a result can hold phone numbers and what was said.
    console.error("unreadable call result", parsed.error?.issues.map((issue) => issue.path.join(".")));
    return Response.json({ error: "Unreadable result" }, { status: 400 });
  }

  // The call can't be repeated, so a passing database problem mustn't lose what the shop said.
  for (let attempt = 1; ; attempt++) {
    try {
      await save(about, parsed.data);
      return Response.json({ ok: true });
    } catch (error) {
      if (attempt === SAVE_ATTEMPTS) {
        console.error("call result not saved", error);
        return Response.json({ error: "Couldn't save the result" }, { status: 500 });
      }
      await new Promise((resolve) => setTimeout(resolve, attempt * 200));
    }
  }
}
