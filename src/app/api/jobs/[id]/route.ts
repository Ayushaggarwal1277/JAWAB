import { dispatcher } from "@/lib/calls";
import { store } from "@/lib/store";

/** The page asks for this every 2 seconds, which also keeps the calls moving. */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  try {
    await dispatcher().advance(id);
    const job = await store().getJob(id);
    if (job) return Response.json({ job });
  } catch (error) {
    console.error("job update failed", error);
    return Response.json({ error: "Couldn't check on the calls. Trying again…" }, { status: 502 });
  }
  return Response.json({ error: "That request has expired. Start a new one." }, { status: 404 });
}
