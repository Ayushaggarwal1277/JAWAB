import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { placeCall } from "@/lib/caller";
import type { Job } from "@/lib/types";

const job: Job = {
  id: "job-1",
  request: {
    service: "ac_repair",
    area: "Indiranagar",
    when: "tomorrow",
    budget: null,
    notes: "",
    language: "hi-IN",
  },
  mode: "demo",
  calls: [],
  queue: [],
  wanted: 1,
};

beforeEach(() => {
  const settings = {
    PUBLIC_URL: "https://jawab.test",
    WEBHOOK_TOKEN: "s3cret",
    SARVAM_ORG_ID: "org",
    SARVAM_WORKSPACE_ID: "ws",
    SARVAM_AGENT_API_KEY: "key",
    SARVAM_APP_ID: "app",
    SARVAM_APP_VERSION: "1",
    SARVAM_CONNECTION_ID: "line",
    SARVAM_AGENT_PHONE: "+910000000000",
  };
  for (const [name, value] of Object.entries(settings)) vi.stubEnv(name, value);
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("placeCall", () => {
  it.each(["demo", "simulate"] as const)("never looks up or rings a shop in %s mode", async (mode) => {
    const fetch = vi.fn();
    vi.stubGlobal("fetch", fetch);
    await expect(placeCall({ ...job, mode }, "shop-1")).rejects.toThrow("no phone");
    expect(fetch).not.toHaveBeenCalled();
  });

  it("rings the visitor's phone with the request, and asks for the result back", async () => {
    const fetch = vi.fn<(url: string, init: RequestInit) => Promise<Response>>(async () =>
      Response.json({ attempt_id: "try-1" }),
    );
    vi.stubGlobal("fetch", fetch);
    expect(await placeCall(job, "shop-1", "+91 11111 11111")).toEqual({ attemptId: "try-1" });
    expect(fetch).toHaveBeenCalledTimes(1);

    const [url, init] = fetch.mock.calls[0];
    expect(url).toBe("https://apps.sarvam.ai/api/outbounds/v1/orgs/org/workspaces/ws/outbounds");
    expect(JSON.parse(init.body as string)).toEqual({
      app_config: {
        app_id: "app",
        app_version: 1,
        connection_config: { connection_id: "line", agent_phone_number: "+910000000000" },
        agent_variables: {
          service: "AC repair",
          area: "Indiranagar",
          when_needed: "tomorrow",
          budget: "",
          notes: "",
        },
        app_overrides: { initial_language_name: "Hindi" },
      },
      user_config: { user_phone_number: "+911111111111" },
      webhook_config: {
        url: "https://jawab.test/api/webhook?token=s3cret",
        metadata: { jobId: "job-1", placeId: "shop-1" },
      },
    });
  });

  it.each([
    ["ta-IN", { initial_language_name: "Tamil" }],
    ["od-IN", { initial_language_name: "Odia" }],
    ["en-IN", { initial_language_name: "English" }],
    // The agent can't speak Urdu, so it opens in the language set up for it.
    ["ur-IN", undefined],
  ])("opens the call in the request's language: %s", async (language, overrides) => {
    const fetch = vi.fn<(url: string, init: RequestInit) => Promise<Response>>(async () =>
      Response.json({ attempt_id: "try-1" }),
    );
    vi.stubGlobal("fetch", fetch);
    await placeCall({ ...job, request: { ...job.request, language } }, "shop-1", "+911111111111");
    expect(JSON.parse(fetch.mock.calls[0][1].body as string).app_config.app_overrides).toEqual(overrides);
  });

  it("reports why Sarvam refused, with phone numbers hidden", async () => {
    const reply = '{"detail":"Unknown connection for +911111111111"}';
    vi.stubGlobal("fetch", vi.fn(async () => new Response(reply, { status: 422 })));
    const failure = placeCall(job, "shop-1", "+911111111111");
    await expect(failure).rejects.toThrow("422");
    await expect(failure).rejects.toThrow("Unknown connection for <phone>");
  });
});

it("reads a PIN code out digit by digit when no area was named", async () => {
  const fetch = vi.fn<(url: string, init: RequestInit) => Promise<Response>>(async () => Response.json({ attempt_id: "x" }));
  vi.stubGlobal("fetch", fetch);
  await placeCall({ ...job, request: { ...job.request, area: "PIN 560038", pincode: "560038" } }, "shop-1", "+91 11111 11111");
  const sent = JSON.parse(fetch.mock.calls[0][1].body as string);
  expect(sent.app_config.agent_variables.area).toBe("PIN code 5 6 0 0 3 8");
});
