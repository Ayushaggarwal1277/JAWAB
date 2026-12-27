import { z } from "zod";
import { parseRequest } from "@/lib/parse-request";

const body = z.object({ text: z.string().max(500), nearby: z.string().max(200).optional() });

export async function POST(request: Request) {
  const parsed = body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return Response.json({ error: "Send a request of up to 500 characters." }, { status: 400 });
  }
  try {
    return Response.json(await parseRequest(parsed.data.text, undefined, parsed.data.nearby));
  } catch (error) {
    console.error("parse failed", error);
    return Response.json(
      { error: "I couldn't read that just now. Please try again." },
      { status: 502 },
    );
  }
}
