import { beforeEach, describe, expect, it, vi } from "vitest";
import { recommend, type Helpers } from "@/lib/recommend";
import type { Answers, CallRecord, RepairRequest } from "@/lib/types";

const request: RepairRequest = {
  service: "plumber", area: "Andheri", when: "tomorrow", budget: 800, notes: "", language: "hi-IN",
};
const answered = (placeId: string, over: Partial<Answers> = {}): CallRecord => ({
  placeId,
  status: "answered",
  answers: { available: "Yes", earliest_time: "Tomorrow 11 am", visit_charge: "₹300", price_estimate: "", price_note: "", ...over },
});

const score = vi.fn<Helpers["score"]>();
const translate = vi.fn<Helpers["translate"]>();
const pick = (calls: CallRecord[], over: Partial<RepairRequest> = {}) =>
  recommend({ ...request, ...over }, calls, { score, translate });

beforeEach(() => {
  vi.resetAllMocks();
  vi.spyOn(console, "error").mockImplementation(() => {});
  score.mockResolvedValue([0.2, 0.9]);
  translate.mockResolvedValue("यह दुकान 11 बजे आ सकती है।");
});

describe("recommend", () => {
  it("returns nothing, and asks nobody, when no shop answered", async () => {
    expect(await pick([{ placeId: "a", status: "no_answer" }, { placeId: "b", status: "no_info" }])).toBeNull();
    expect(score).not.toHaveBeenCalled();
  });

  it("picks the shop that fits best and explains it in the person's language", async () => {
    expect(await pick([answered("a"), answered("b")])).toEqual({
      placeId: "b", fits: true, reason: "यह दुकान 11 बजे आ सकती है।", language: "hi-IN",
    });
  });

  it.each(["No", "no, fully booked", "Nahi", "नहीं"])("never picks a shop that said %j", async (available) => {
    score.mockResolvedValue([0.1]);
    expect((await pick([answered("a", { available }), answered("b")]))?.placeId).toBe("b");
    expect(score.mock.calls[0][1]).toHaveLength(1);
    expect(await pick([answered("a", { available })])).toBeNull();
  });

  it("says so when even the best shop doesn't really fit", async () => {
    score.mockResolvedValue([0.2, 0.3]);
    expect(await pick([answered("a"), answered("b")])).toMatchObject({ placeId: "b", fits: false });
    expect(translate.mock.calls[0][0]).toMatch(/^This does not fully match/);
  });

  it("falls back to the first available shop when scoring fails", async () => {
    score.mockRejectedValue(new Error("down"));
    expect(await pick([answered("a"), answered("b")])).toMatchObject({ placeId: "a", fits: false });
    // Nobody checked, so it mustn't claim a mismatch.
    expect(translate.mock.calls[0][0]).not.toMatch(/match/);
  });

  const plain = {
    reason: "The mechanic can come tomorrow 11 am. The visit charge is ₹300. The shop did not tell the repair price.",
    language: "en-IN",
  };

  it("explains using only the shop's own answers, without translating English", async () => {
    expect(await pick([answered("a"), answered("b")], { language: "en-IN" })).toMatchObject(plain);
    expect(translate).not.toHaveBeenCalled();
  });

  it("doesn't claim a shop can come when it never said so", async () => {
    const calls = [answered("a"), answered("b", { available: "unclear", earliest_time: "" })];
    expect((await pick(calls, { language: "en-IN" }))?.reason).toMatch(/^The shop did not say whether they can come\./);
  });

  it("adds the rupee sign to bare prices", async () => {
    const calls = [answered("a"), answered("b", { visit_charge: "300", price_estimate: "600-800" })];
    expect((await pick(calls, { language: "en-IN" }))?.reason).toMatch(
      /The visit charge is ₹300\. The repair price is ₹600 to ₹800\.$/,
    );
  });

  it("passes on the shop's note", async () => {
    const calls = [answered("a"), answered("b", { price_note: "Price after seeing it." })];
    expect((await pick(calls, { language: "en-IN" }))?.reason).toMatch(/The shop said: "Price after seeing it"\.$/);
  });

  it("says what the shop first asked for, and doesn't quote the agent's own note as the shop's words", async () => {
    const calls = [answered("a"), answered("b", { visit_charge: "250", price_note: "first said 300" })];
    const reason = (await pick(calls, { language: "en-IN" }))?.reason;
    expect(reason).toMatch(/The visit charge is ₹250\..*The shop first asked for ₹300\.$/);
    expect(reason).not.toContain("The shop said");
  });

  it("stays in English when the translation fails", async () => {
    translate.mockRejectedValue(new Error("down"));
    expect(await pick([answered("a"), answered("b")])).toMatchObject(plain);
  });

  it.each(["Visit is only ₹250.", "केवल ₹२५० में।", "It costs ₹30."])(
    "drops a translation with a number the shop never gave: %s",
    async (reason) => {
      translate.mockResolvedValue(reason);
      expect(await pick([answered("a"), answered("b")])).toMatchObject(plain);
    },
  );

  it("reads Urdu digits", async () => {
    translate.mockResolvedValue("صرف ۳۰۰ روپے۔");
    expect(await pick([answered("a"), answered("b")])).toMatchObject({ reason: "صرف ۳۰۰ روپے۔" });
  });

  it("accepts Indian digits and commas", async () => {
    translate.mockResolvedValue("₹१,२०० लगेंगे।");
    const calls = [answered("a"), answered("b", { price_estimate: "1200" })];
    expect(await pick(calls)).toMatchObject({ reason: "₹१,२०० लगेंगे।" });
  });
});
