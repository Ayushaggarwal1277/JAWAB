import { beforeEach, describe, expect, it, vi } from "vitest";
import { MemoryKv } from "@/lib/memory-kv";
import { createStore } from "@/lib/store";

const holder = vi.hoisted(() => ({ store: undefined as unknown }));
vi.mock("@/lib/store", async (original) => ({
  ...(await original<typeof import("@/lib/store")>()),
  store: () => holder.store,
}));

import { overVisitorLimit, PER_VISITOR } from "@/lib/limits";

let kv: MemoryKv;
const from = (ip?: string) => new Request("http://test", { headers: ip ? { "x-forwarded-for": ip } : {} });
const useUp = async (ip: string) => {
  for (let i = 0; i < PER_VISITOR.searches; i++) expect(await overVisitorLimit(from(ip), "searches")).toBeNull();
};

beforeEach(() => {
  vi.useRealTimers();
  vi.stubEnv("NODE_ENV", "production");
  vi.stubEnv("WEBHOOK_TOKEN", "salt");
  kv = new MemoryKv();
  holder.store = createStore(kv);
});

describe("overVisitorLimit", () => {
  it("stops one visitor at the limit without affecting others", async () => {
    await useUp("203.0.113.5");
    const refusal = await overVisitorLimit(from("203.0.113.5"), "searches");
    expect(refusal?.status).toBe(429);
    expect((await refusal?.json()).error).toBe(
      `Your connection has used its ${PER_VISITOR.searches} shop searches for today. You get more after midnight.`,
    );
    expect(await overVisitorLimit(from("203.0.113.6"), "searches")).toBeNull();
  });
  it("counts each kind of request on its own", async () => {
    await useUp("203.0.113.5");
    expect(await overVisitorLimit(from("203.0.113.5"), "parses")).toBeNull();
  });
  it("starts again the next day in India", async () => {
    vi.useFakeTimers({ now: new Date("2026-12-28T18:29:00Z"), toFake: ["Date"] }); // 23:59 IST
    await useUp("203.0.113.5");
    expect(await overVisitorLimit(from("203.0.113.5"), "searches")).not.toBeNull();
    vi.setSystemTime(new Date("2026-12-28T18:31:00Z"));
    expect(await overVisitorLimit(from("203.0.113.5"), "searches")).toBeNull();
  });
  it("treats one home's IPv6 addresses as one visitor", async () => {
    await useUp("2001:db8:1:2::1");
    expect(await overVisitorLimit(from("2001:0db8:0001:0002:aaaa:bbbb:cccc:dddd"), "searches")).not.toBeNull();
    expect(await overVisitorLimit(from("2001:db8:1:3::1"), "searches")).toBeNull();
  });
  it("stores no address, and lets everything it stores expire", async () => {
    const saved = vi.spyOn(kv, "incr");
    await overVisitorLimit(from("203.0.113.5"), "searches");
    expect(saved).toHaveBeenCalledOnce();
    expect(saved.mock.calls[0][0]).not.toContain("203.0.113");
    expect(kv.keysWithoutExpiry()).toEqual([]);
  });
  it("doesn't get in the way during development, or lump together visitors it can't tell apart", async () => {
    for (let i = 0; i <= PER_VISITOR.searches; i++) expect(await overVisitorLimit(from(), "searches")).toBeNull();
    vi.stubEnv("NODE_ENV", "development");
    for (let i = 0; i <= PER_VISITOR.searches; i++) expect(await overVisitorLimit(from("::1"), "searches")).toBeNull();
  });
});
