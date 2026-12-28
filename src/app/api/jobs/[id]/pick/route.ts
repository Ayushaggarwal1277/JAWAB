import { isDone } from "@/lib/progress";
import { recommend } from "@/lib/recommend";
import { store } from "@/lib/store";

/** Suggests a shop once calling is finished. Worked out once per request, then reused. */
export async function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  try {
    const job = await store().getJob(id);
    if (!job) return Response.json({ error: "That request has expired." }, { status: 404 });
    if (job.pick) return Response.json({ pick: job.pick });
    if (!isDone(job)) return Response.json({ error: "Calls are still going on." }, { status: 409 });
    const pick = await recommend(job.request, job.calls);
    if (pick) await store().savePick(id, pick);
    return Response.json({ pick });
  } catch (error) {
    console.error("recommendation failed", error);
    return Response.json({ error: "I couldn't compare the answers just now." }, { status: 502 });
  }
}
