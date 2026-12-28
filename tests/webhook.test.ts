import { beforeEach, describe, expect, it, vi } from "vitest";

const { finish, getJob } = vi.hoisted(() => ({ finish: vi.fn(), getJob: vi.fn() }));
vi.mock("@/lib/calls", () => ({ dispatcher: () => ({ finish }) }));
vi.mock("@/lib/store", () => ({ store: () => ({ getJob }) }));

import { POST } from "@/app/api/webhook/route";

const payload = {
  attempt_id: "try-1",
  connectivity_status: "connected",
  output_agent_variables: { available: "yes", visit_charge: 300, earliest_time: null, other: "x" },
  interaction_transcript: [{ role: "user", en_text: "Yes" }],
  user_phone_number: "secret",
  metadata: { jobId: "job", placeId: "a" },
};
const send = (body: unknown, token = "right") =>
  POST(new Request(`http://test/api/webhook?token=${token}`, { method: "POST", body: JSON.stringify(body) }));

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubEnv("WEBHOOK_TOKEN", "right");
  getJob.mockResolvedValue({ calls: [{ placeId: "a", status: "calling", attemptId: "try-1" }] });
});

describe("POST /api/webhook", () => {
  it("saves a connected call's answers as text, leaving gaps empty", async () => {
    expect((await send(payload)).status).toBe(200);
    expect(finish).toHaveBeenCalledWith("job", "a", {
      status: "answered",
      answers: { available: "yes", visit_charge: "300", earliest_time: "", price_estimate: "", price_note: "" },
      transcript: [{ role: "user", en_text: "Yes" }],
    });
  });

  it.each([["busy", "busy"], ["no_answer", "no_answer"], ["failed", "failed"], [null, "failed"]])(
    "reads connectivity %s as %s",
    async (connectivity_status, status) => {
      await send({ ...payload, connectivity_status, output_agent_variables: null, interaction_transcript: null });
      expect(finish).toHaveBeenCalledWith("job", "a", { status });
    },
  );

  // What Sarvam really sends for a single outbound call, which differs from its campaign docs.
  const real = {
    attempt_id: "try-1",
    status: "connected",
    failure_reason: null,
    output_agent_variables: { available: "unclear", earliest_time: "", visit_charge: "", price_estimate: "", price_note: "" },
    webhook_config: { url: "https://jawab.test", metadata: { jobId: "job", placeId: "a" } },
    interaction_transcript: [{ role: "user", en_text: "Who is speaking?", indic_text: "आप कौन बोल रहे हैं?" }],
    recording_url: null,
  };

  it("reads the format used for single outbound calls", async () => {
    const output_agent_variables = { ...real.output_agent_variables, available: "yes" };
    expect((await send({ ...real, output_agent_variables })).status).toBe(200);
    expect(finish).toHaveBeenCalledWith("job", "a", {
      status: "answered",
      answers: { available: "yes", earliest_time: "", visit_charge: "", price_estimate: "", price_note: "" },
      transcript: [{ role: "user", en_text: "Who is speaking?" }],
    });
  });

  it.each([
    ["unclear", real.output_agent_variables],
    ["missing", null],
  ])("doesn't count a call as answered when the answers are %s", async (_name, output_agent_variables) => {
    await send({ ...real, output_agent_variables });
    expect(finish).toHaveBeenCalledWith("job", "a", {
      status: "no_info",
      transcript: [{ role: "user", en_text: "Who is speaking?" }],
    });
  });

  it("keeps the answers when some lines of the transcript are odd", async () => {
    const interaction_transcript = [
      { role: "system", en_text: "end_call" },
      { role: "user", en_text: null },
      "noise",
      { role: "user", en_text: "Yes" },
    ];
    const output_agent_variables = { ...real.output_agent_variables, available: "yes" };
    expect((await send({ ...real, output_agent_variables, interaction_transcript })).status).toBe(200);
    expect(finish).toHaveBeenCalledWith(
      "job", "a",
      expect.objectContaining({ status: "answered", transcript: [{ role: "user", en_text: "Yes" }] }),
    );
  });

  it.each(["text", 5, { a: 1 }])("keeps the answers when the transcript is %j", async (interaction_transcript) => {
    const output_agent_variables = { ...real.output_agent_variables, available: "yes" };
    expect((await send({ ...real, output_agent_variables, interaction_transcript })).status).toBe(200);
    expect(finish).toHaveBeenCalledWith("job", "a", expect.objectContaining({ status: "answered" }));
  });

  it("counts a call as answered when a price is the only thing given", async () => {
    await send({ ...real, output_agent_variables: { ...real.output_agent_variables, visit_charge: "300" } });
    expect(finish).toHaveBeenCalledWith("job", "a", expect.objectContaining({ status: "answered" }));
  });

  it("reads an unanswered call in that format", async () => {
    await send({ ...real, status: "no_answer", output_agent_variables: null, interaction_transcript: null });
    expect(finish).toHaveBeenCalledWith("job", "a", { status: "no_answer" });
  });

  it("tries again when saving fails, so a paid call's answers aren't lost", async () => {
    finish.mockRejectedValueOnce(new Error("database down"));
    getJob.mockRejectedValueOnce(new Error("database down"));
    expect((await send(payload)).status).toBe(200);
    expect(finish).toHaveBeenCalledTimes(2);
  });

  it("reports a failure when saving keeps failing", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    finish.mockRejectedValue(new Error("database down"));
    expect((await send(payload)).status).toBe(500);
    expect(finish).toHaveBeenCalledTimes(3);
    finish.mockReset();
  });

  it("refuses a wrong token, or any token when none is set", async () => {
    expect((await send(payload, "wrong")).status).toBe(401);
    vi.stubEnv("WEBHOOK_TOKEN", "");
    expect((await send(payload, "")).status).toBe(401);
    expect(finish).not.toHaveBeenCalled();
  });

  it("ignores a result for a different attempt, an unknown job or an unknown shop", async () => {
    await send({ ...payload, attempt_id: "other" });
    await send({ ...payload, metadata: { jobId: "job", placeId: "z" } });
    getJob.mockResolvedValue(null);
    await send(payload);
    expect(finish).not.toHaveBeenCalled();
  });

  it("rejects a body it can't read", async () => {
    expect((await send({ hello: 1 })).status).toBe(400);
  });
});
