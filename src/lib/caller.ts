import type { PlaceCall } from "./dispatch";
import { getPhone } from "./places";
import type { Service } from "./types";

const SPOKEN: Record<Service, string> = {
  ac_repair: "AC repair",
  electrician: "electrician",
  plumber: "plumber",
};

function setting(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is not set`);
  return value;
}

/** Starts one phone call through the Sarvam voice agent. The result arrives at /api/webhook. */
export const placeCall: PlaceCall = async (job, placeId, testerPhone) => {
  const phone = testerPhone ?? (await getPhone(placeId));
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
            area: request.area,
            when_needed: request.when,
            budget: request.budget === null ? "" : String(request.budget),
            notes: request.notes,
          },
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
