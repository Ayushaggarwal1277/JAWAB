import { describe, expect, it } from "vitest";
import { firstAsked, formatAnswer, formatPrice, slipRows } from "@/lib/format";

describe("formatAnswer", () => {
  it.each([undefined, "", "  ", "NA", "n/a", "unknown", "Unclear"])("shows %j as not given", (value) => {
    expect(formatAnswer(value)).toBe("Not given");
  });
  it("starts with a capital", () => expect(formatAnswer("yes")).toBe("Yes"));
  it("keeps a real answer", () => expect(formatAnswer("₹300")).toBe("₹300"));
});

describe("firstAsked", () => {
  it.each([["first said 300", "₹300"], ["First asked for ₹1,200.", "₹1,200"], ["first said Rs. 300", "₹300"]])(
    "reads %j as %s",
    (note, price) => expect(firstAsked(note)).toBe(price),
  );
  it.each(["", "Price after seeing it", "first said 300, then parts extra", "first visit 300"])(
    "leaves %j as the shop's own note",
    (note) => expect(firstAsked(note)).toBe(""),
  );
});

describe("formatPrice", () => {
  it.each([
    ["300", "₹300"],
    ["600-800", "₹600 to ₹800"],
    ["1,200 – 1500", "₹1,200 to ₹1500"],
    ["₹300", "₹300"],
    ["Free if repaired", "Free if repaired"],
    ["", "Not given"],
  ])("shows %j as %s", (value, shown) => expect(formatPrice(value)).toBe(shown));
});

describe("slipRows", () => {
  const request = {
    service: "ac_repair" as const,
    area: "Indiranagar",
    when: "tomorrow",
    budget: 1500,
    notes: "",
    language: "hi-IN",
  };
  it("turns a request into readable rows", () => {
    expect(slipRows(request)).toEqual([
      { label: "Service", value: "AC repair", given: true },
      { label: "Area", value: "Indiranagar", given: true },
      { label: "When", value: "Tomorrow", given: true },
      { label: "Budget", value: "Up to ₹1,500", given: true },
      { label: "Problem", value: "Not given", given: false },
    ]);
  });
  it("shows a missing budget as not given", () => {
    expect(slipRows({ ...request, budget: null })[3]).toEqual({
      label: "Budget",
      value: "Not given",
      given: false,
    });
  });
});
