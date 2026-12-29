import { beforeEach, describe, expect, it, vi } from "vitest";

const sarvam = vi.hoisted(() => ({ transcribe: vi.fn(), speak: vi.fn() }));
const recommend = vi.hoisted(() => vi.fn());
const getShops = vi.hoisted(() => vi.fn());
const db = vi.hoisted(() => ({
  getJob: vi.fn(), savePick: vi.fn(), countTranscriptToday: vi.fn(), countSpeechToday: vi.fn(), countSearchToday: vi.fn(),
}));
vi.mock("@/lib/sarvam", () => sarvam);
vi.mock("@/lib/places", () => ({ getShops }));
vi.mock("@/lib/recommend", () => ({ recommend }));
vi.mock("@/lib/store", () => ({ store: () => db }));

import { POST as pickShop } from "@/app/api/jobs/[id]/pick/route";
import { GET as shops } from "@/app/api/jobs/[id]/shops/route";
import { GET as speech } from "@/app/api/jobs/[id]/speech/route";
import { POST as transcribe } from "@/app/api/transcribe/route";

const params = { params: Promise.resolve({ id: "job" }) };
const pick = { placeId: "a", fits: true, reason: "11 am works.", language: "en-IN" };
const job = { id: "job", request: {}, mode: "demo", wanted: 1, queue: [], calls: [{ placeId: "a", status: "answered" }] };

beforeEach(() => {
  vi.resetAllMocks();
  vi.spyOn(console, "error").mockImplementation(() => {});
  db.countTranscriptToday.mockResolvedValue(1);
  db.countSpeechToday.mockResolvedValue(1);
  db.getJob.mockResolvedValue(job);
});

describe("POST /api/transcribe", () => {
  const send = (bytes: number, type = "audio/webm;codecs=opus") =>
    transcribe(new Request("http://test", { method: "POST", headers: { "Content-Type": type }, body: new Uint8Array(bytes) }));

  it("returns the words that were spoken", async () => {
    sarvam.transcribe.mockResolvedValue(" नल टूटा है ");
    expect(await (await send(10)).json()).toEqual({ text: "नल टूटा है" });
  });
  it("asks again when nothing was heard", async () => {
    sarvam.transcribe.mockResolvedValue(" ");
    expect((await send(10)).status).toBe(422);
  });
  it.each([[0, "audio/webm"], [2_000_001, "audio/webm"], [10, "text/plain"]])(
    "refuses %i bytes of %s before spending anything",
    async (bytes, type) => {
      expect((await send(bytes, type)).status).toBe(400);
      expect(db.countTranscriptToday).not.toHaveBeenCalled();
    },
  );
  it("stops at the daily cap", async () => {
    db.countTranscriptToday.mockResolvedValue(101);
    expect((await send(10)).status).toBe(429);
    expect(sarvam.transcribe).not.toHaveBeenCalled();
  });
  it("gives a clear error when Saaras fails", async () => {
    sarvam.transcribe.mockRejectedValue(new Error("down"));
    expect((await send(10)).status).toBe(502);
  });
});

describe("POST /api/jobs/:id/pick", () => {
  const send = () => pickShop(new Request("http://test", { method: "POST" }), params);

  it("works out the pick once and saves it", async () => {
    recommend.mockResolvedValue(pick);
    expect(await (await send()).json()).toEqual({ pick });
    expect(db.savePick).toHaveBeenCalledWith("job", pick);
  });
  it("reuses a saved pick", async () => {
    db.getJob.mockResolvedValue({ ...job, pick });
    expect(await (await send()).json()).toEqual({ pick });
    expect(recommend).not.toHaveBeenCalled();
  });
  it("waits until calling is finished", async () => {
    db.getJob.mockResolvedValue({ ...job, calls: [{ placeId: "a", status: "calling" }] });
    expect((await send()).status).toBe(409);
  });
  it("doesn't know a request that has expired", async () => {
    db.getJob.mockResolvedValue(null);
    expect((await send()).status).toBe(404);
  });
});

describe("GET /api/jobs/:id/shops", () => {
  const load = () => shops(new Request("http://test"), params);

  it("looks up the request's shops again", async () => {
    db.countSearchToday.mockResolvedValue(1);
    db.getJob.mockResolvedValue({ ...job, request: { area: "Andheri" } });
    getShops.mockResolvedValue([{ placeId: "a" }]);
    expect(await (await load()).json()).toEqual({ shops: [{ placeId: "a" }] });
    expect(getShops).toHaveBeenCalledWith(["a"], expect.objectContaining({ area: "Andheri" }));
  });
  it("counts towards the daily search cap", async () => {
    db.countSearchToday.mockResolvedValue(61);
    expect((await load()).status).toBe(429);
    expect(getShops).not.toHaveBeenCalled();
  });
  it("doesn't know a request that has expired", async () => {
    db.getJob.mockResolvedValue(null);
    expect((await load()).status).toBe(404);
  });
});

describe("GET /api/jobs/:id/speech", () => {
  const listen = () => speech(new Request("http://test"), params);

  it("reads the saved reason aloud in its language", async () => {
    db.getJob.mockResolvedValue({ ...job, pick });
    sarvam.speak.mockResolvedValue(new Response("mp3").body);
    const response = await listen();
    expect(response.headers.get("Content-Type")).toBe("audio/mpeg");
    expect(await response.text()).toBe("mp3");
    expect(sarvam.speak).toHaveBeenCalledWith(pick.reason, "en-IN");
  });
  it("has nothing to read before there is a pick", async () => {
    expect((await listen()).status).toBe(404);
  });
  it("stops at the daily cap", async () => {
    db.getJob.mockResolvedValue({ ...job, pick });
    db.countSpeechToday.mockResolvedValue(101);
    expect((await listen()).status).toBe(429);
    expect(sarvam.speak).not.toHaveBeenCalled();
  });
});
