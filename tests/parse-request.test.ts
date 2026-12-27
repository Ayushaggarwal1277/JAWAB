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
