import "server-only";
import { SarvamAIClient, type SarvamAI } from "sarvamai";
import { z } from "zod";

let client: SarvamAIClient | undefined;

function sarvam(): SarvamAIClient {
  const key = process.env.SARVAM_API_KEY;
  if (!key) throw new Error("SARVAM_API_KEY is not set");
  // The default is 60 seconds, far longer than anyone waits at a "Reading…" button.
  client ??= new SarvamAIClient({ apiSubscriptionKey: key, timeoutInSeconds: 20 });
  return client;
}

/** Ask Sarvam 105B for JSON that matches `schema`. Retries once if the reply doesn't fit. */
export async function chatJson<T>(
  system: string,
  user: string,
  schema: z.ZodType<T>,
): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt < 2; attempt++) {
    const response = await sarvam().chat.completionsV2({
      model: "sarvam-105b",
      messages: [
        { role: "system", content: system },
        { role: "user", content: user },
      ],
      reasoning_effort: "low",
      max_tokens: 2048,
      response_format: {
        type: "json_schema",
        json_schema: {
          name: "result",
          strict: true,
          schema: z.toJSONSchema(schema) as Record<string, unknown>,
        },
      },
    });
    try {
      return schema.parse(JSON.parse(response.choices[0]?.message.content ?? ""));
    } catch (error) {
      lastError = error;
    }
  }
  throw new Error("Sarvam 105B returned an unusable reply", { cause: lastError });
}

/** Asks Sarvam Prism one yes/no question about each item. Returns the chance of "yes", in order. */
export async function yesChances(
  state: Record<string, unknown>,
  question: string,
  items: Record<string, unknown>[],
): Promise<number[]> {
  const { answers } = await sarvam().decisions.create({
    model: "sarvam-prism",
    state,
    questions: Object.fromEntries(
      items.map((item, index) => [`q${index}`, { type: "noul", instructions: { question, ...item } }]),
    ),
  });
  return items.map((_, index) => {
    const answer = answers[`q${index}`];
    if (answer?.type !== "noul") throw new Error("Sarvam Prism skipped a question");
    return answer.noul;
  });
}

/** The language a text is written in, such as "mr-IN". Null if Sarvam can't tell. */
export async function detectLanguage(text: string): Promise<string | null> {
  return (await sarvam().text.identifyLanguage({ input: text })).language_code ?? null;
}

/** Speech in any Indian language to text, with Saaras. */
export async function transcribe(audio: ArrayBuffer, type: string): Promise<string> {
  const { transcript } = await sarvam().speechToText.transcribe({
    file: new File([audio], "request", { type }),
    model: "saaras:v4",
    mode: "transcribe",
    language_code: "unknown",
  });
  return transcript;
}

/** English to any of the 22 scheduled Indian languages, with Sarvam Translate. */
export async function translate(text: string, language: string): Promise<string> {
  const { translated_text } = await sarvam().text.translate({
    input: text,
    source_language_code: "en-IN",
    target_language_code: language as SarvamAI.TranslateTargetLanguage,
    // The same gender as the default Bulbul voice.
    speaker_gender: "Male",
    model: "sarvam-translate:v1",
  });
  return translated_text;
}

/** Text to MP3 speech, with Bulbul. Streamed, so it starts playing before all of it is ready. */
export async function speak(text: string, language: string): Promise<ReadableStream<Uint8Array>> {
  const audio = await sarvam().textToSpeech.convertStream({
    text,
    language_code: language as SarvamAI.TextToSpeechLanguage,
    model: "bulbul:v4-flash",
    output_audio_codec: "mp3",
  });
  const stream = audio.stream();
  if (!stream) throw new Error("Bulbul sent no audio");
  return stream as ReadableStream<Uint8Array>;
}
