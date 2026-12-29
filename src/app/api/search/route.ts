import { callChoices } from "@/lib/calls";
import { overVisitorLimit } from "@/lib/limits";
import { findShops } from "@/lib/places";
import { rankShops } from "@/lib/rank";
import { pointInIndia, repairRequest } from "@/lib/schema";
import { store } from "@/lib/store";

const body = repairRequest.extend({ from: pointInIndia.optional(), near: pointInIndia.optional() });

export async function POST(request: Request) {
  const parsed = body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return Response.json({ error: "Tell me the service and the area first." }, { status: 400 });
  }
  const { from, near, ...repair } = parsed.data;
  // Several cities share area names, so a name alone could find shops in the wrong one.
  if (!repair.pincode && !from && !near) {
    return Response.json({ error: "Add your PIN code, or use your location." }, { status: 400 });
  }
  try {
    const refusal = await overVisitorLimit(request, "searches");
    if (refusal) return refusal;
    const cap = Number(process.env.DAILY_SEARCH_CAP || 60);
    if ((await store().countSearchToday()) > cap) {
      return Response.json(
        { error: "Jawab has used up today's shop searches. Please try again tomorrow." },
        { status: 429 },
      );
    }
    const shops = rankShops(await findShops(repair, { from, near }), "best");
    if (!shops.length) {
      return Response.json({
        shops,
        message: repair.pincode
          ? "I couldn't find shops there. Check that the area and PIN code match, or try a nearby one."
          : "I couldn't find shops with a phone number there. Try a nearby area.",
      });
    }
    return Response.json({ shops, choices: callChoices() });
  } catch (error) {
    console.error("search failed", error);
    return Response.json(
      { error: "I couldn't search for shops just now. Please try again." },
      { status: 502 },
    );
  }
}
