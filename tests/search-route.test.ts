import { beforeEach, describe, expect, it, vi } from "vitest";

const { findShops, countSearchToday } = vi.hoisted(() => ({
  findShops: vi.fn(),
  countSearchToday: vi.fn(),
}));
vi.mock("@/lib/places", () => ({ findShops }));
vi.mock("@/lib/store", () => ({ store: () => ({ countSearchToday }) }));

import { POST } from "@/app/api/search/route";

const request = { service: "plumber", area: "X", pincode: "400058", when: "now", budget: null, notes: "", language: "en-IN" };
const post = (body: unknown) =>
  POST(new Request("http://test/api/search", { method: "POST", body: JSON.stringify(body) }));

beforeEach(() => {
  vi.clearAllMocks();
  countSearchToday.mockResolvedValue(1);
});

describe("POST /api/search", () => {
  it("rejects a request without an area, before spending a search", async () => {
    expect((await post({ ...request, area: " " })).status).toBe(400);
    expect(countSearchToday).not.toHaveBeenCalled();
  });

  it("explains when no shops are found", async () => {
    findShops.mockResolvedValue([]);
    expect(await (await post(request)).json()).toEqual({
      shops: [],
      message: "I couldn't find shops there. Check that the area and PIN code match, or try a nearby one.",
    });
  });

  it("needs a PIN code or a location before spending a search", async () => {
    const nowhere = { ...request, pincode: undefined };
    expect((await post(nowhere)).status).toBe(400);
    expect((await post({ ...request, pincode: "4000" })).status).toBe(400);
    expect(countSearchToday).not.toHaveBeenCalled();
    findShops.mockResolvedValue([]);
    expect((await post({ ...nowhere, near: { latitude: 19, longitude: 72 } })).status).toBe(200);
  });

  it("stops at the daily cap without asking Google", async () => {
    countSearchToday.mockResolvedValue(41);
    expect((await post(request)).status).toBe(429);
    expect(findShops).not.toHaveBeenCalled();
  });

  it("gives a clear error when Google fails", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    findShops.mockRejectedValue(new Error("down"));
    expect((await post(request)).status).toBe(502);
  });
});
