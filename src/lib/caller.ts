import type { PlaceCall } from "./dispatch";
import { getPhone } from "./places";
import type { Service } from "./types";

const SPOKEN: Record<Service, string> = {
  ac_repair: "AC repair",
  electrician: "electrician",
  plumber: "plumber",
};

/** The languages a Sarvam voice agent speaks, by the names its API expects. */
const AGENT_LANGUAGE: Record<string, string> = {
  as: "Assamese",
  bn: "Bengali",
  en: "English",
  gu: "Gujarati",
  hi: "Hindi",
  kn: "Kannada",
  ml: "Malayalam",
  mr: "Marathi",
  od: "Odia",
  pa: "Punjabi",
  ta: "Tamil",
  te: "Telugu",
};

/** Opens the call in the request's language, or in the agent's own if it can't speak that one. */
function openingLanguage(code: string) {
  const name = AGENT_LANGUAGE[code.split("-")[0]];
  return name && { initial_language_name: name };
}

/** Spaces out a PIN code, so it is read digit by digit and not as five lakh sixty thousand. */
const spokenArea = (area: string) =>
  area.replace(/^PIN (\d{6})$/, (_, digits: string) => `PIN code ${[...digits].join(" ")}`);

function setting(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is not set`);
  return value;
}

/** Starts one phone call through the Sarvam voice agent. The result arrives at /api/webhook. */
export const placeCall: PlaceCall = async (job, placeId, ownPhone) => {
  // A shop's own number is only ever looked up for a live call.
  if (job.mode !== "live" && !ownPhone) throw new Error("no phone was given for this call");
  const phone = ownPhone ?? (await getPhone(placeId));
  const { request } = job;
  const webhook = new URL("/api/webhook", setting("PUBLIC_URL"));
  webhook.searchParams.set("token", setting("WEBHOOK_TOKEN"));

  const response = await fetch(
    `https://apps.sarvam.ai/api/outbounds/v1/orgs/${setting("SARVAM_ORG_ID")}/workspaces/${setting("SARVAM_WORKSPACE_ID")}/outbounds`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-API-Key": setting("SARVAM_AGENT_API_KEY") },
      body: JSON.stringify({
        app_config: {
          app_id: setting("SARVAM_APP_ID"),
          app_version: Number(setting("SARVAM_APP_VERSION")),
          connection_config: {
            connection_id: setting("SARVAM_CONNECTION_ID"),
            agent_phone_number: setting("SARVAM_AGENT_PHONE"),
          },
          agent_variables: {
            service: SPOKEN[request.service],
            area: spokenArea(request.area),
            when_needed: request.when,
            budget: request.budget === null ? "" : String(request.budget),
            notes: request.notes,
          },
          app_overrides: openingLanguage(request.language),
        },
        user_config: { user_phone_number: phone.replace(/[^+\d]/g, "") },
        webhook_config: { url: webhook.href, metadata: { jobId: job.id, placeId } },
      }),
      signal: AbortSignal.timeout(15_000),
    },
  );
  if (!response.ok) {
    // The reply can repeat phone numbers, which mustn't end up in logs.
    const reason = (await response.text()).slice(0, 500).replace(/\+?\d[\d\s-]{8,}\d/g, "<phone>");
    throw new Error(`Sarvam refused the call: ${response.status} ${reason}`);
  }
  const { attempt_id } = (await response.json()) as { attempt_id: string };
  return { attemptId: attempt_id };
};
