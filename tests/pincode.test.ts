import { describe, expect, it } from "vitest";
import { findPincode, readPincode, withoutPincode } from "@/lib/pincode";

describe("findPincode", () => {
  it.each([
    ["Indiranagar 560038 mein AC repair", "560038"],
    ["plumber in Andheri, 400 058", "400058"],
    ["करोल बाग ११०००५ में प्लंबर", "110005"],
    ["சென்னை ௬௦௦௦௧௭", "600017"],
    ["دہلی ۱۱۰۰۰۵", "110005"],
  ])("finds the PIN code in %s", (text, pincode) => {
    expect(findPincode(text)).toBe(pincode);
  });
  it.each(["AC repair under 800", "call me on 9876543210", "+91 98765 43210", "012345 is not one", ""])(
    "finds none in %j",
    (text) => expect(findPincode(text)).toBeNull(),
  );
});

describe("readPincode", () => {
  it.each([["560038", "560038"], [" 560 038 ", "560038"], ["५६००३८", "560038"]])("reads %j", (typed, pincode) => {
    expect(readPincode(typed)).toBe(pincode);
  });
  it.each(["56003", "5600381", "060038", "Indiranagar 560038", ""])("refuses %j", (typed) => {
    expect(readPincode(typed)).toBeNull();
  });
});

it.each([
  ["Indiranagar, Bengaluru 560038", "Indiranagar, Bengaluru"],
  ["Indiranagar - 560 038", "Indiranagar"],
  ["560038", ""],
  ["Sector 62, Noida", "Sector 62, Noida"],
])("takes the PIN code out of the area %j", (area, left) => {
  expect(withoutPincode(area)).toBe(left);
});
