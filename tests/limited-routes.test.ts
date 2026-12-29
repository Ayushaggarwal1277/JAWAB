import { beforeEach, describe, expect, it, vi } from "vitest";

const { overVisitorLimit, touched } = vi.hoisted(() => ({ overVisitorLimit: vi.fn(), touched: vi.fn() }));
vi.mock("@/lib/limits", () => ({ overVisitorLimit }));
// Any daily count, search, call or paid request made after a refusal is a mistake.
const job = { id: "job", request: { area: "X" }, calls: [], queue: [], pick: { reason: "x", language: "en-IN" } };
vi.mock("@/lib/store", () => ({
  store: () => new Proxy({}, { get: (_, name) => (name === "getJob" ? async () => job : touched) }),
}));
vi.mock("@/lib/places", () => ({ findShops: touched, getShops: touched, nameArea: touched }));
vi.mock("@/lib/parse-request", () => ({ parseRequest: touched }));
vi.mock("@/lib/sarvam", () => ({ transcribe: touched, speak: touched }));

import { POST as jobs } from "@/app/api/jobs/route";
import { GET as shops } from "@/app/api/jobs/[id]/shops/route";
import { GET as speech } from "@/app/api/jobs/[id]/speech/route";
import { POST as locate } from "@/app/api/locate/route";
import { POST as parse } from "@/app/api/parse/route";
import { POST as search } from "@/app/api/search/route";
import { POST as transcribe } from "@/app/api/transcribe/route";

const request = { service: "plumber", area: "X", pincode: "400058", when: "now", budget: null, notes: "", language: "en-IN" };
const json = (body: object) => new Request("http://test", { method: "POST", body: JSON.stringify(body) });
const params = { params: Promise.resolve({ id: "job" }) };
const recording = () =>
  new Request("http://test", { method: "POST", headers: { "Content-Type": "audio/webm" }, body: new Uint8Array(9) });

beforeEach(() => {
  vi.clearAllMocks();
  overVisitorLimit.mockResolvedValue(Response.json({ error: "Enough for today" }, { status: 429 }));
});

describe("the limit for each visitor", () => {
  it.each([
    ["parses", () => parse(json({ text: "plumber" }))],
    ["searches", () => search(json(request))],
    ["locates", () => locate(json({ latitude: 19, longitude: 73 }))],
    ["transcripts", () => transcribe(recording())],
    ["jobs", () => jobs(json({ request, picks: ["a"], backups: [] }))],
    ["reloads", () => shops(new Request("http://test"), params)],
    ["speeches", () => speech(new Request("http://test"), params)],
  ])("covers %s before anything is counted or paid for", async (what, send) => {
    expect((await send()).status).toBe(429);
    expect(overVisitorLimit).toHaveBeenCalledWith(expect.any(Request), what);
    expect(touched).not.toHaveBeenCalled();
  });
});
