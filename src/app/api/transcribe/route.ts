import { overVisitorLimit } from "@/lib/limits";
import { transcribe } from "@/lib/sarvam";
import { store } from "@/lib/store";

// Far more than 30 seconds of speech needs.
const MAX_BYTES = 2_000_000;

/** Turns a spoken request into text. The recording is used once and never stored. */
export async function POST(request: Request) {
  const type = (request.headers.get("content-type") ?? "").split(";")[0];
  const audio = await request.arrayBuffer();
  if (!/^(audio|video)\/(webm|mp4|ogg)$/.test(type) || !audio.byteLength || audio.byteLength > MAX_BYTES) {
    return Response.json({ error: "That recording can't be used. Type your request instead." }, { status: 400 });
  }
  try {
    const refusal = await overVisitorLimit(request, "transcripts");
    if (refusal) return refusal;
    if ((await store().countTranscriptToday()) > Number(process.env.DAILY_VOICE_CAP || 100)) {
      return Response.json(
        { error: "Jawab has used up today's voice requests. Type your request instead." },
        { status: 429 },
      );
    }
    const text = (await transcribe(audio, type)).trim();
    if (text) return Response.json({ text: text.slice(0, 500) });
    return Response.json({ error: "I didn't hear anything. Try again, closer to the phone." }, { status: 422 });
  } catch (error) {
    console.error("transcription failed", error);
    return Response.json(
      { error: "I couldn't understand the recording just now. Try again, or type your request." },
      { status: 502 },
    );
  }
}
