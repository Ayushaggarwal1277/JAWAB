import { beforeEach, describe, expect, it, vi } from "vitest";

const { parseRequest, countParseToday } = vi.hoisted(() => ({ parseRequest: vi.fn(), countParseToday: vi.fn() }));
vi.mock("@/lib/parse-request", () => ({ parseRequest }));
vi.mock("@/lib/store", () => ({ store: () => ({ countParseToday }) }));

import { POST } from "@/app/api/parse/route";

const post = (body: unknown) => POST(new Request("http://test", { method: "POST", body: JSON.stringify(body) }));

beforeEach(() => {
  vi.resetAllMocks();
  countParseToday.mockResolvedValue(1);
  parseRequest.mockResolvedValue({ ok: false, question: "Which area should I look in?" });
});

describe("POST /api/parse", () => {
  it("reads a request", async () => {
    expect(await (await post({ text: "plumber" })).json()).toEqual({ ok: false, question: "Which area should I look in?" });
  });
  it("refuses a request that is too long before counting it", async () => {
    expect((await post({ text: "a".repeat(501) })).status).toBe(400);
    expect(countParseToday).not.toHaveBeenCalled();
  });
  it("stops at the daily cap without asking Sarvam", async () => {
    countParseToday.mockResolvedValue(301);
    expect((await post({ text: "plumber" })).status).toBe(429);
    expect(parseRequest).not.toHaveBeenCalled();
  });
});
