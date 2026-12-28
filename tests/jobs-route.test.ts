import { beforeEach, describe, expect, it, vi } from "vitest";

const db = vi.hoisted(() => ({ createJob: vi.fn(), getJob: vi.fn() }));
const advance = vi.hoisted(() => vi.fn());
vi.mock("@/lib/store", () => ({ store: () => db }));
vi.mock("@/lib/calls", async (original) => ({
  ...(await original<typeof import("@/lib/calls")>()),
  dispatcher: () => ({ advance }),
}));

import { POST } from "@/app/api/jobs/route";

const request = { service: "plumber", area: "X", when: "now", budget: null, notes: "", language: "en-IN" };
const send = (passcode?: string) =>
  POST(new Request("http://test", {
    method: "POST",
    body: JSON.stringify({ request, picks: ["a"], backups: [], passcode }),
  }));
const modeUsed = () => db.createJob.mock.calls[0]?.[2];

beforeEach(() => {
  vi.resetAllMocks();
  vi.unstubAllEnvs();
  db.createJob.mockResolvedValue({ id: "job" });
  db.getJob.mockResolvedValue({ id: "job" });
});

describe("POST /api/jobs in demo mode", () => {
  beforeEach(() => {
    vi.stubEnv("CALL_MODE", "demo");
    vi.stubEnv("DEMO_PASSCODE", "open-sesame");
  });

  it.each([undefined, "", "  "])("gives a practice run when the passcode is %j", async (passcode) => {
    expect((await send(passcode)).status).toBe(200);
    expect(modeUsed()).toBe("simulate");
  });
  it.each(["open-sesame", " open-sesame "])("rings testers with the right passcode, %j", async (passcode) => {
    expect((await send(passcode)).status).toBe(200);
    expect(modeUsed()).toBe("demo");
  });
  it("refuses a wrong passcode instead of quietly starting a practice run", async () => {
    expect((await send("guess")).status).toBe(403);
    expect(db.createJob).not.toHaveBeenCalled();
  });
  it("never rings testers when no passcode has been set up", async () => {
    vi.stubEnv("DEMO_PASSCODE", "");
    expect((await send("anything")).status).toBe(403);
    await send();
    expect(modeUsed()).toBe("simulate");
  });
  it("doesn't accept the live passcode", async () => {
    vi.stubEnv("LIVE_PASSCODE", "live-one");
    expect((await send("live-one")).status).toBe(403);
  });
});

describe("POST /api/jobs in the other modes", () => {
  it("still refuses live calls without the live passcode", async () => {
    vi.stubEnv("CALL_MODE", "live");
    vi.stubEnv("LIVE_PASSCODE", "live-one");
    vi.stubEnv("DEMO_PASSCODE", "open-sesame");
    expect((await send()).status).toBe(403);
    expect((await send("open-sesame")).status).toBe(403);
    expect((await send("live-one")).status).toBe(200);
    expect(modeUsed()).toBe("live");
  });
  it("needs no passcode for practice", async () => {
    vi.stubEnv("CALL_MODE", "simulate");
    expect((await send()).status).toBe(200);
    expect(modeUsed()).toBe("simulate");
  });
});
