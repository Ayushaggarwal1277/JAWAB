import { canSpeak } from "@/lib/format";
import { overVisitorLimit } from "@/lib/limits";
import { speak } from "@/lib/sarvam";
import { store } from "@/lib/store";

/** Reads the saved recommendation aloud. Only text Jawab wrote itself can be spoken. */
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  try {
    const pick = (await store().getJob(id))?.pick;
    if (!pick || !canSpeak(pick.language)) {
      return Response.json({ error: "There is nothing to read aloud." }, { status: 404 });
    }
    const refusal = await overVisitorLimit(request, "speeches");
    if (refusal) return refusal;
    if ((await store().countSpeechToday()) > Number(process.env.DAILY_VOICE_CAP || 100)) {
      return Response.json({ error: "Jawab has used up today's voice replies." }, { status: 429 });
    }
    return new Response(await speak(pick.reason, pick.language), {
      headers: { "Content-Type": "audio/mpeg", "Cache-Control": "private, max-age=86400" },
    });
  } catch (error) {
    console.error("speech failed", error);
    return Response.json({ error: "I couldn't read that aloud just now." }, { status: 502 });
  }
}
