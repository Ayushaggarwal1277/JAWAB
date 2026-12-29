import { beforeEach, describe, expect, it, vi } from "vitest";
import { createDispatcher, type PlaceCall, type Settings } from "@/lib/dispatch";
import { MemoryKv } from "@/lib/memory-kv";
import { createStore } from "@/lib/store";
import type { CallMode, RepairRequest } from "@/lib/types";

const request: RepairRequest = {
  service: "plumber", area: "Andheri", when: "today", budget: null, notes: "", language: "hi-IN",
};
const SHOPS = ["a", "b", "c", "d", "e", "f"];
const NOON = Date.parse("2026-12-28T12:00:00+05:30");

let clock: number;
let store: ReturnType<typeof createStore>;
let placeCall: ReturnType<typeof vi.fn<PlaceCall>>;

beforeEach(() => {
  clock = NOON;
  store = createStore(new MemoryKv());
  placeCall = vi.fn<PlaceCall>(async (_job, placeId) => ({ attemptId: `try-${placeId}` }));
});

const dispatcher = (settings: Partial<Settings> = {}) =>
  createDispatcher(store, placeCall, { dailyCap: 40, ...settings }, () => clock);

async function start(mode: CallMode, wanted: number, settings?: Partial<Settings>) {
  const run = dispatcher(settings);
  const { id } = await store.createJob(request, SHOPS, mode, wanted);
  await run.advance(id);
  return { id, run };
}
const called = () => placeCall.mock.calls.map(([, placeId]) => placeId);
const statusOf = async (id: string) =>
  Object.fromEntries((await store.getJob(id))!.calls.map((call) => [call.placeId, call.status]));

describe("live calls", () => {
  it("rings at most 4 shops at once, then the rest as lines free up", async () => {
    const { id, run } = await start("live", 5);
    expect(called()).toEqual(["a", "b", "c", "d"]);
    await run.finish(id, "a", { status: "answered" });
    expect(called()).toEqual(["a", "b", "c", "d", "e"]);
  });

  it.each(["no_answer", "busy", "failed", "no_info"] as const)("tries a backup shop after %s", async (status) => {
    const { id, run } = await start("live", 2);
    await run.finish(id, "a", { status });
    expect(called()).toEqual(["a", "b", "c"]);
  });

  it("doesn't call a backup once every wanted shop has answered", async () => {
    const { id, run } = await start("live", 2);
    await run.finish(id, "a", { status: "answered" });
    await run.finish(id, "b", { status: "answered" });
    expect(called()).toEqual(["a", "b"]);
  });

  it("ignores a repeated result", async () => {
    const { id, run } = await start("live", 2);
    await run.finish(id, "a", { status: "no_answer" });
    await run.finish(id, "a", { status: "answered" });
    expect(called()).toEqual(["a", "b", "c"]);
    expect((await statusOf(id)).a).toBe("no_answer");
  });

  it("never rings a shop twice when two updates arrive together", async () => {
    const { id, run } = await start("live", 4);
    await Promise.all([
      run.finish(id, "a", { status: "busy" }),
      run.finish(id, "b", { status: "busy" }),
      run.advance(id),
    ]);
    expect(called().sort()).toEqual(SHOPS);
  });

  it("moves on when a call can't be placed", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    placeCall.mockRejectedValueOnce(new Error("refused"));
    const { id } = await start("live", 1);
    expect(called()).toEqual(["a", "b"]);
    expect(await statusOf(id)).toMatchObject({ a: "failed", b: "calling" });
  });

  it("gives up on a call whose result never comes", async () => {
    const { id, run } = await start("live", 1);
    clock += 11 * 60_000;
    await run.advance(id);
    expect(await statusOf(id)).toMatchObject({ a: "failed", b: "calling" });
  });

  it("stops at the daily cap and says why", async () => {
    const { id } = await start("live", 4, { dailyCap: 2 });
    expect(called()).toHaveLength(2);
    expect((await store.getJob(id))?.stopped).toMatch(/today/);
  });

  it("places no calls outside 9 am to 7 pm", async () => {
    clock = Date.parse("2026-12-28T19:05:00+05:30");
    const { id } = await start("live", 2);
    expect(called()).toEqual([]);
    expect((await store.getJob(id))?.stopped).toMatch(/9 am/);
  });
});

describe("when the database hiccups", () => {
  const failOnce = (matches: (patch: object) => boolean) => {
    const real = store.updateCall;
    let failed = false;
    store.updateCall = async (jobId, placeId, patch) => {
      if (!failed && matches(patch)) {
        failed = true;
        throw new Error("database down");
      }
      return real(jobId, placeId, patch);
    };
  };

  it("accepts a result again if saving it failed the first time", async () => {
    const { id, run } = await start("live", 1);
    failOnce((patch) => "status" in patch);
    await expect(run.finish(id, "a", { status: "answered" })).rejects.toThrow("database down");
    await run.finish(id, "a", { status: "answered" });
    expect((await statusOf(id)).a).toBe("answered");
  });

  it("still ends a call whose result was claimed but never saved", async () => {
    const { id, run } = await start("live", 1);
    await store.claimFinish(id, "a"); // The server died right after this.
    clock += 11 * 60_000;
    await run.advance(id);
    expect(await statusOf(id)).toMatchObject({ a: "failed", b: "calling" });
  });

  it("moves on from a shop whose call never started because the server died", async () => {
    const run = dispatcher();
    const { id } = await store.createJob(request, SHOPS, "live", 1);
    await store.takeNext(id); // The server died right after this.
    await run.advance(id);
    expect(called()).toEqual(["b"]);
    expect(await statusOf(id)).toMatchObject({ a: "failed", b: "calling" });
  });

  it("doesn't call a backup when a call went out but its ID couldn't be saved", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    failOnce((patch) => "attemptId" in patch);
    const { id } = await start("live", 1);
    expect(called()).toEqual(["a"]);
    expect((await statusOf(id)).a).toBe("calling");
  });
});

describe("demo calls", () => {
  const OWN = "+919876543210";
  const startDemo = async () => {
    const run = dispatcher();
    const { id } = await store.createJob(request, ["a"], "demo");
    return { id, run };
  };

  it("rings the visitor's own phone once, and nobody else when they don't pick up", async () => {
    const { id, run } = await startDemo();
    await run.advance(id, OWN);
    await run.finish(id, "a", { status: "no_answer" });
    await run.advance(id);
    expect(placeCall.mock.calls.map(([, , phone]) => phone)).toEqual([OWN]);
  });

  it("never rings the shop itself when the number is missing", async () => {
    const { id, run } = await startDemo();
    await run.advance(id);
    expect(placeCall).not.toHaveBeenCalled();
    expect((await store.getJob(id))?.stopped).toMatch(/your phone/);
  });

  it("never hands a visitor's number to a live call", async () => {
    const run = dispatcher();
    const { id } = await store.createJob(request, ["a"], "live");
    await run.advance(id, OWN);
    expect(placeCall.mock.calls[0][2]).toBeUndefined();
  });
});

describe("simulated calls", () => {
  it("finishes a whole request without placing a call, including a no-answer and a missing price", async () => {
    const { id, run } = await start("simulate", 4);
    for (let i = 0; i < 20; i++) {
      clock += 3_000;
      await run.advance(id);
    }
    const job = (await store.getJob(id))!;
    expect(placeCall).not.toHaveBeenCalled();
    expect(job.calls.filter((call) => call.status === "answered")).toHaveLength(4);
    expect(job.calls.some((call) => call.status === "no_answer")).toBe(true);
    expect(job.calls.some((call) => call.status === "answered" && !call.answers?.price_estimate)).toBe(true);
  });
});
