import { expect, it } from "vitest";
import { indianMobile } from "@/lib/phone";

it.each(["9876543210", "98765 43210", "+91 98765-43210", "919876543210", "09876543210", "९८७६५४३२१०"])(
  "reads %s as a mobile number",
  (typed) => expect(indianMobile(typed)).toBe("+919876543210"),
);
it.each(["", "12345", "5876543210", "080 2345 6789", "+1 415 555 0100", "98765432101", "9876543210 or 9876543211", "tel:9876543210"])(
  "refuses %j",
  (typed) => expect(indianMobile(typed)).toBeNull(),
);
