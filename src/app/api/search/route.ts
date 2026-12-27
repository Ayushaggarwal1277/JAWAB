import { z } from "zod";
import { pointInIndia } from "@/lib/india";
import { findShops } from "@/lib/places";
import { rankShops } from "@/lib/rank";
import { store } from "@/lib/store";

const body = z.object({
  service: z.enum(["ac_repair", "electrician", "plumber"]),
  area: z.string().trim().min(1).max(200),
  when: z.string().max(200),
  budget: z.number().positive().nullable(),
  notes: z.string().max(500),
  language: z.string().max(20),
  from: pointInIndia.optional(),
});

export async function POST(request: Request) {
  const parsed = body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return Response.json({ error: "Tell me the service and the area first." }, { status: 400 });
  }
  const { from, ...repair } = parsed.data;
  try {
    const cap = Number(process.env.DAILY_SEARCH_CAP || 40);
    if ((await store().countSearchToday()) > cap) {
      return Response.json(
        { error: "Jawab has used up today's shop searches. Please try again tomorrow." },
        { status: 429 },
      );
    }
    const shops = rankShops(await findShops(repair, from), "best");
    if (!shops.length) {
      return Response.json({
        shops,
        message: "I couldn't find shops with a phone number there. Try a nearby area.",
      });
    }
    return Response.json({ shops });
  } catch (error) {
    console.error("search failed", error);
    return Response.json(
      { error: "I couldn't search for shops just now. Please try again." },
      { status: 502 },
    );
  }
}
