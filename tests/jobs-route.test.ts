import { beforeEach, describe, expect, it, vi } from "vitest";

const db = vi.hoisted(() => ({ createJob: vi.fn(), getJob: vi.fn(), countVisitorToday: vi.fn() }));
const advance = vi.hoisted(() => vi.fn());
vi.mock("@/lib/store", () => ({ store: () => db }));
vi.mock("@/lib/calls", async (original) => ({
  ...(await original<typeof import("@/lib/calls")>()),
  dispatcher: () => ({ advance }),
}));

import { POST } from "@/app/api/jobs/route";
import { callChoices } from "@/lib/calls";

const request = { service: "plumber", area: "X", when: "now", budget: null, notes: "", language: "en-IN" };
const send = (choice: object = {}) =>
  POST(new Request("http://test", {
    method: "POST",
    body: JSON.stringify({ request, picks: ["a", "b"], backups: ["c"], ...choice }),
  }));
const mine = { mode: "demo", passcode: "open-sesame", phone: "98765 43210", ownPhone: true };

beforeEach(() => {
  vi.resetAllMocks();
  vi.unstubAllEnvs();
  vi.stubEnv("CALL_MODE", "live");
  vi.stubEnv("DEMO_PASSCODE", "open-sesame");
  vi.stubEnv("LIVE_PASSCODE", "live-one");
  db.createJob.mockResolvedValue({ id: "job" });
  db.getJob.mockResolvedValue({ id: "job" });
  db.countVisitorToday.mockResolvedValue(1);
});

describe("ringing nobody", () => {
  it.each([{}, { mode: "simulate" }, { passcode: "live-one" }])("is what happens for %j", async (choice) => {
    expect((await send(choice)).status).toBe(200);
    expect(db.createJob).toHaveBeenCalledWith(request, ["a", "b", "c"], "simulate", 2);
  });
});

describe("ringing the visitor's own phone", () => {
  it("rings it once, for the first shop picked", async () => {
    expect((await send(mine)).status).toBe(200);
    expect(db.createJob).toHaveBeenCalledWith(request, ["a"], "demo");
    expect(advance).toHaveBeenCalledWith("job", "+919876543210");
  });
  it("never saves the number, or sends it back", async () => {
    const reply = await (await send(mine)).text();
    const saved = JSON.stringify([db.createJob.mock.calls, db.countVisitorToday.mock.calls]);
    expect(saved + reply).not.toMatch(/98765/);
  });
  it.each([
    ["a wrong passcode", { passcode: "guess" }, 403],
    ["no passcode", { passcode: " " }, 403],
    ["the real-shop passcode", { passcode: "live-one" }, 403],
    ["a landline", { phone: "080 2345 6789" }, 400],
    ["no number", { phone: "" }, 400],
    ["an unticked box", { ownPhone: false }, 400],
  ])("refuses %s", async (_what, change, status) => {
    expect((await send({ ...mine, ...change })).status).toBe(status);
    expect(db.createJob).not.toHaveBeenCalled();
  });
  it("stops after three calls to one phone in a day", async () => {
    db.countVisitorToday.mockResolvedValue(3);
    expect((await send(mine)).status).toBe(200);
    db.countVisitorToday.mockResolvedValue(4);
    expect((await send(mine)).status).toBe(429);
    expect(advance).toHaveBeenCalledTimes(1);
  });
});

describe("ringing real shops", () => {
  it("needs its own passcode", async () => {
    expect((await send({ mode: "live", passcode: "open-sesame" })).status).toBe(403);
    expect((await send({ mode: "live" })).status).toBe(403);
    expect(db.createJob).not.toHaveBeenCalled();
    expect((await send({ mode: "live", passcode: " live-one " })).status).toBe(200);
    expect(db.createJob).toHaveBeenCalledWith(request, ["a", "b", "c"], "live", 2);
    expect(advance).toHaveBeenCalledWith("job", undefined);
  });
});

describe("what a visitor is offered", () => {
  it("is everything that has a passcode", () => {
    expect(callChoices()).toEqual(["simulate", "demo", "live"]);
    vi.stubEnv("LIVE_PASSCODE", "");
    expect(callChoices()).toEqual(["simulate", "demo"]);
  });
  it.each([["DEMO_PASSCODE", mine], ["LIVE_PASSCODE", { mode: "live", passcode: "" }]])(
    "never includes calls without %s",
    async (name, choice) => {
      vi.stubEnv(name, "");
      expect((await send({ ...choice, passcode: "" })).status).toBe(403);
    },
  );
  it("is only practice when calls are switched off, whatever the passcode", async () => {
    vi.stubEnv("CALL_MODE", "simulate");
    expect(callChoices()).toEqual(["simulate"]);
    expect((await send(mine)).status).toBe(403);
    expect((await send({ mode: "live", passcode: "live-one" })).status).toBe(403);
  });
  it("is only practice on a developer's machine by default, and by passcode once deployed", () => {
    vi.stubEnv("CALL_MODE", "");
    expect(callChoices()).toEqual(["simulate"]);
    vi.stubEnv("NODE_ENV", "production");
    expect(callChoices()).toEqual(["simulate", "demo", "live"]);
  });
});
