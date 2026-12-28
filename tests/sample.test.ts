import { describe, expect, it } from "vitest";
import { isGiven } from "@/lib/format";
import { LANE, LANGUAGES, LAST_BEAT, SAMPLE_CALLS, seatsAt, type SampleCall } from "@/lib/sample";

const beats = Array.from({ length: LAST_BEAT + 1 }, (_, beat) => beat);
const answered = SAMPLE_CALLS.filter((call) => call.status === "answered");

describe("the sample round", () => {
  it("starts with four shops waiting and ends with one best fit", () => {
    expect(seatsAt(0).map((seat) => seat.status)).toEqual(["queued", "queued", "queued", "queued"]);
    expect(seatsAt(LAST_BEAT).filter((seat) => seat.best)).toHaveLength(1);
    expect(seatsAt(LAST_BEAT - 1).some((seat) => seat.best)).toBe(false);
  });
  it("walks each pawn forward, home once its shop has answered, and back if nobody picks up", () => {
    for (let seat = 0; seat < 4; seat++) {
      let before = seatsAt(0)[seat];
      for (const beat of beats) {
        const now = seatsAt(beat)[seat];
        if (now.status === "no_answer") expect(now.at).toBe(0);
        else if (now.call === before.call) expect(now.at).toBeGreaterThanOrEqual(before.at);
        expect(now.at === LANE).toBe(now.status === "answered");
        before = now;
      }
    }
  });
  it("rings another shop after one doesn't answer, as a real request does", () => {
    const seat = SAMPLE_CALLS.find((call) => call.status === "no_answer")!.seat;
    const seen = new Set(beats.map((beat) => seatsAt(beat)[seat].status));
    expect(seen).toContain("no_answer");
    expect(seatsAt(LAST_BEAT)[seat].status).toBe("answered");
  });
});

describe("the sample conversations", () => {
  it.each(answered.map((call) => [call.shop, call] as [string, SampleCall]))(
    "%s: every answer comes from exactly one line, and nothing is made up",
    (_, call) => {
      const from = call.turns.flatMap((turn) => turn.gives ?? []);
      const given = Object.entries(call.answers!).filter(([key, value]) => key !== "price_note" && isGiven(value));
      expect([...from].sort()).toEqual(given.map(([key]) => key).sort());
      expect(call.turns.filter((turn) => turn.gives).every((turn) => turn.who === "shop")).toBe(true);
    },
  );
  it("says it is an AI assistant in the first line, and translates everything that isn't in English", () => {
    for (const call of answered) {
      expect(call.turns[0].en).toMatch(/AI assistant/);
      for (const turn of call.turns) if (turn.lang !== "en") expect(turn.en).toBeTruthy();
    }
  });
});

it("offers the same request in twelve different ways of writing", () => {
  expect(new Set(LANGUAGES.map((language) => language.text)).size).toBe(12);
  expect(LANGUAGES.every((language) => language.text.length < 500)).toBe(true);
});
