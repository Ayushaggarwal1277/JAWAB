import { z } from "zod";
import { overVisitorLimit } from "@/lib/limits";
import { parseRequest } from "@/lib/parse-request";
import { store } from "@/lib/store";

const body = z.object({ text: z.string().max(500), nearby: z.string().max(200).optional() });

export async function POST(request: Request) {
  const parsed = body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return Response.json({ error: "Send a request of up to 500 characters." }, { status: 400 });
  }
  try {
    const refusal = await overVisitorLimit(request, "parses");
    if (refusal) return refusal;
    if ((await store().countParseToday()) > Number(process.env.DAILY_PARSE_CAP || 300)) {
      return Response.json(
        { error: "Jawab has read all the requests it can today. Please try again tomorrow." },
        { status: 429 },
      );
    }
    return Response.json(await parseRequest(parsed.data.text, undefined, parsed.data.nearby));
  } catch (error) {
    console.error("parse failed", error);
    return Response.json(
      { error: "I couldn't read that just now. Please try again." },
      { status: 502 },
    );
  }
}
