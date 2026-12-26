import "server-only";
import { SarvamAIClient } from "sarvamai";
import { z } from "zod";

let client: SarvamAIClient | undefined;

function sarvam(): SarvamAIClient {
  const key = process.env.SARVAM_API_KEY;
  if (!key) throw new Error("SARVAM_API_KEY is not set");
  client ??= new SarvamAIClient({ apiSubscriptionKey: key });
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
