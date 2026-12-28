import { overVisitorLimit } from "@/lib/limits";
import { nameArea } from "@/lib/places";
import { pointInIndia } from "@/lib/schema";
import { store } from "@/lib/store";

/** Names the area a person is in. The coordinates are used once and never stored. */
export async function POST(request: Request) {
  const point = pointInIndia.safeParse(await request.json().catch(() => null));
  if (!point.success) {
    return Response.json({ error: "Jawab only covers India. Type an area instead." }, { status: 400 });
  }
  try {
    const refusal = await overVisitorLimit(request, "locates");
    if (refusal) return refusal;
    const cap = Number(process.env.DAILY_SEARCH_CAP || 40);
    const area = (await store().countLocateToday()) > cap ? null : await nameArea(point.data);
    if (area) return Response.json({ area });
  } catch (error) {
    console.error("locate failed", error);
  }
  return Response.json(
    { error: "I couldn't work out your area. Type it in your request instead." },
    { status: 502 },
  );
}
