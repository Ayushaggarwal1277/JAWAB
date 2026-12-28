import { overVisitorLimit } from "@/lib/limits";
import { getShops } from "@/lib/places";
import { store } from "@/lib/store";

/** Fresh details of a request's shops, for a page that was reloaded. */
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  try {
    const job = await store().getJob(id);
    if (!job) return Response.json({ error: "That request has expired. Start a new one." }, { status: 404 });
    const refusal = await overVisitorLimit(request, "reloads");
    if (refusal) return refusal;
    if ((await store().countSearchToday()) > Number(process.env.DAILY_SEARCH_CAP || 40)) {
      return Response.json({ error: "Jawab has used up today's shop searches." }, { status: 429 });
    }
    const ids = job.calls.map((call) => call.placeId);
    return Response.json({ shops: await getShops(ids, job.request.area) });
  } catch (error) {
    console.error("shop details failed", error);
    return Response.json({ error: "I couldn't load the shop details just now." }, { status: 502 });
  }
}
