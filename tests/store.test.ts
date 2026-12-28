import { beforeEach, describe, expect, it } from "vitest";
import { MemoryKv } from "@/lib/memory-kv";
import { isDone } from "@/lib/progress";
import { createStore } from "@/lib/store";
import type { RepairRequest } from "@/lib/types";

const request: RepairRequest = {
  service: "ac_repair",
  area: "Indiranagar",
  when: "tomorrow",
  budget: 800,
  notes: "",
  language: "en-IN",
};

let kv: MemoryKv;
let store: ReturnType<typeof createStore>;
beforeEach(() => {
  kv = new MemoryKv();
  store = createStore(kv);
});

const callFor = async (jobId: string, placeId: string) =>
  (await store.getJob(jobId))?.calls.find((call) => call.placeId === placeId);

describe("jobs", () => {
  it("reads back a new job with every shop queued in order", async () => {
    const job = await store.createJob(request, ["a", "b"], "simulate");
    expect(await store.getJob(job.id)).toEqual({
      id: job.id,
      request,
      mode: "simulate",
      calls: [
        { placeId: "a", status: "queued" },
        { placeId: "b", status: "queued" },
      ],
      queue: ["a", "b"],
      wanted: 2,
    });
  });

  it("returns null for an unknown job", async () => {
    expect(await store.getJob("nope")).toBeNull();
  });

  it("gives everything it stores an expiry", async () => {
    const job = await store.createJob(request, ["a"], "demo");
    await store.updateCall(job.id, "a", { status: "calling" });
    await store.claimFinish(job.id, "a");
    await store.countCallToday();
    expect(kv.keysWithoutExpiry()).toEqual([]);
  });
});

describe("savePick", () => {
  it("keeps the recommendation with the job", async () => {
    const { id } = await store.createJob(request, ["a"], "demo");
    const pick = { placeId: "a", fits: true, reason: "11 am works.", language: "en-IN" };
    await store.savePick(id, pick);
    expect((await store.getJob(id))?.pick).toEqual(pick);
  });
});

describe("a shop just taken off the queue", () => {
  it("counts as being called, so the job doesn't look finished before the call starts", async () => {
    const { id } = await store.createJob(request, ["a"], "live");
    await store.takeNext(id);
    const job = (await store.getJob(id))!;
    expect(job.calls[0].status).toBe("calling");
    expect(isDone(job)).toBe(false);
  });
});

describe("updateCall", () => {
  it("keeps both results when two shops finish together", async () => {
    const job = await store.createJob(request, ["a", "b"], "demo");
    await Promise.all([
      store.updateCall(job.id, "a", { status: "answered" }),
      store.updateCall(job.id, "b", { status: "busy" }),
    ]);
    expect((await store.getJob(job.id))?.calls.map((call) => call.status)).toEqual([
      "answered",
      "busy",
    ]);
  });

  it("keeps both patches when they reach the same shop together", async () => {
    const job = await store.createJob(request, ["a"], "demo");
    await Promise.all([
      store.updateCall(job.id, "a", { attemptId: "123" }),
      store.updateCall(job.id, "a", { status: "answered" }),
    ]);
    expect(await callFor(job.id, "a")).toEqual({
      placeId: "a",
      status: "answered",
      attemptId: "123",
    });
  });

  it("ignores fields that are undefined", async () => {
    const job = await store.createJob(request, ["a"], "demo");
    await store.updateCall(job.id, "a", { status: "calling", failure: undefined });
    await store.updateCall(job.id, "a", { failure: undefined });
    expect(await callFor(job.id, "a")).toEqual({ placeId: "a", status: "calling" });
  });
});

describe("claimFinish", () => {
  it("succeeds once per shop, even when claimed in parallel", async () => {
    const job = await store.createJob(request, ["a", "b"], "demo");
    const claims = await Promise.all([
      store.claimFinish(job.id, "a"),
      store.claimFinish(job.id, "a"),
    ]);
    expect(claims.filter(Boolean)).toHaveLength(1);
    expect(await store.claimFinish(job.id, "b")).toBe(true);
  });
});

describe("takeNext", () => {
  it("hands out each shop once, stops after 6, and skips duplicates", async () => {
    const ids = ["a", "a", "b", "c", "d", "e", "f", "g"];
    const job = await store.createJob(request, ids, "demo");
    const taken = [];
    for (let i = 0; i < 7; i++) taken.push(await store.takeNext(job.id));
    expect(taken).toEqual(["a", "b", "c", "d", "e", "f", null]);
  });
});

describe("daily counts", () => {
  it("counts searches apart from calls", async () => {
    await store.countCallToday();
    expect(await store.countSearchToday()).toBe(1);
  });

  it("counts up, and starts again at midnight in India", async () => {
    const beforeMidnight = new Date("2026-12-27T18:29:00Z"); // 23:59 IST
    const afterMidnight = new Date("2026-12-27T18:31:00Z"); // 00:01 IST
    expect(await store.countCallToday(beforeMidnight)).toBe(1);
    expect(await store.countCallToday(beforeMidnight)).toBe(2);
    expect(await store.countCallToday(afterMidnight)).toBe(1);
  });
});
