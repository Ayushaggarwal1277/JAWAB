import { describe, expect, it } from "vitest";
import { formatAnswer, slipRows } from "@/lib/format";

describe("formatAnswer", () => {
  it.each([undefined, "", "  ", "NA", "n/a", "unknown", "Unclear"])("shows %j as not given", (value) => {
    expect(formatAnswer(value)).toBe("Not given");
  });
  it("keeps a real answer", () => expect(formatAnswer("₹300")).toBe("₹300"));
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
