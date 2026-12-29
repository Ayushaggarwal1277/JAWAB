import { describe, expect, it, vi } from "vitest";
import { parseRequest } from "@/lib/parse-request";

const full = {
  service: "ac_repair",
  area: "Indiranagar",
  when: "tomorrow",
  budget: 800,
  notes: "",
  language: "en-IN",
};
const fake = (over: object = {}) => vi.fn().mockResolvedValue({ ...full, ...over });

describe("parseRequest", () => {
  it("returns a full request", async () => {
    const result = await parseRequest("AC repair near Indiranagar tomorrow under 800", fake());
    expect(result).toEqual({ ok: true, request: full });
  });

  it("asks when the area is missing", async () => {
    const result = await parseRequest("AC kharab hai", fake({ area: "  " }));
    expect(result).toEqual({ ok: false, question: "Which area should I look in?" });
  });

  it("uses the person's location when no area is named", async () => {
    const result = await parseRequest("AC kharab hai", fake({ area: "" }), "Indiranagar, Bengaluru");
    expect(result).toMatchObject({ ok: true, request: { area: "Indiranagar, Bengaluru" } });
  });

  it("lets a named area win over the person's location", async () => {
    const result = await parseRequest("AC repair in Andheri", fake({ area: "Andheri" }), "Pune");
    expect(result).toMatchObject({ ok: true, request: { area: "Andheri" } });
  });

  it("keeps a PIN code out of the area's name", async () => {
    const named = await parseRequest("x", fake({ area: "Andheri West, 400058" }), "PIN 400058");
    expect(named).toMatchObject({ request: { area: "Andheri West" } });
    const unnamed = await parseRequest("x", fake({ area: "400058" }), "PIN 400058");
    expect(unnamed).toMatchObject({ request: { area: "PIN 400058" } });
  });

  it("explains unsupported services", async () => {
    const result = await parseRequest("book a flight", fake({ service: "other" }));
    expect(result).toEqual({
      ok: false,
      question:
        "I can call AC repair, electrician and plumber shops right now. Which do you need?",
    });
  });

  it("rejects empty text without calling the model", async () => {
    const chat = fake();
    expect(await parseRequest("   ", chat)).toMatchObject({ ok: false });
    expect(chat).not.toHaveBeenCalled();
  });

  it("falls back to 'as soon as possible' when no time is given", async () => {
    const result = await parseRequest("plumber in Andheri", fake({ when: "" }));
    expect(result).toMatchObject({ ok: true, request: { when: "as soon as possible" } });
  });

  it("drops a budget that makes no sense", async () => {
    const result = await parseRequest("plumber in Andheri", fake({ budget: -5 }));
    expect(result).toMatchObject({ ok: true, request: { budget: null } });
  });
});

describe("the request's language", () => {
  const languageOf = async (text: string, said: string, detect = vi.fn()) => {
    const result = await parseRequest(text, fake({ language: said }), "", detect);
    return result.ok && result.request.language;
  };

  it("tells Marathi from Hindi, which share a script", async () => {
    const detect = vi.fn().mockResolvedValue("mr-IN");
    expect(await languageOf("ठाण्यात प्लंबर हवा आहे", "hi-IN", detect)).toBe("mr-IN");
  });
  it.each([
    ["nothing", vi.fn().mockResolvedValue(null)],
    ["an error", vi.fn().mockRejectedValue(new Error("down"))],
  ])("keeps the first answer when detection gives %s", async (_name, detect) => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(await languageOf("पुणे में प्लंबर चाहिए", "hi-IN", detect)).toBe("hi-IN");
  });
  it("knows Urdu by its script", async () => {
    expect(await languageOf("دہلی میں پلمبر چاہیے", "hi-IN")).toBe("ur-IN");
  });
  it.each([
    ["pa-IN", "ਮੋਹਾਲੀ ਵਿੱਚ ਪਲੰਬਰ ਚਾਹੀਦਾ ਹੈ"],
    ["gu-IN", "સુરતમાં પ્લમ્બર જોઈએ છે"],
    ["od-IN", "ଭୁବନେଶ୍ୱରରେ ପ୍ଲମ୍ବର ଦରକାର"],
    ["ta-IN", "சென்னையில் பிளம்பர் தேவை"],
    ["te-IN", "హైదరాబాద్‌లో ప్లంబర్ కావాలి"],
    ["kn-IN", "ಮೈಸೂರಿನಲ್ಲಿ ಪ್ಲಂಬರ್ ಬೇಕು"],
    ["ml-IN", "കൊച്ചിയിൽ പ്ലംബർ വേണം"],
  ])("knows %s by its script even if the model says Hindi", async (language, text) => {
    expect(await languageOf(text, "hi-IN")).toBe(language);
  });
  it("doesn't spend a detection on other scripts", async () => {
    const detect = vi.fn();
    expect(await languageOf("Pune mein plumber chahiye", "hi-IN", detect)).toBe("hi-IN");
    expect(detect).not.toHaveBeenCalled();
  });
  it.each([["ne-NP", "ne-IN"], ["or-IN", "od-IN"], ["ta", "ta-IN"]])("writes %s as %s", async (said, code) => {
    expect(await languageOf("x", said)).toBe(code);
  });
});
