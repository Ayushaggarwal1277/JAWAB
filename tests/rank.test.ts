import { describe, expect, it } from "vitest";
import { rankShops } from "@/lib/rank";
import type { Shop } from "@/lib/types";

const shop = (placeId: string, over: Partial<Shop> = {}): Shop => ({
  placeId,
  name: placeId,
  phone: "+91 00000 00000",
  rating: 4.5,
  reviews: 100,
  distanceKm: 1,
  address: "",
  ...over,
});
const order = (shops: Shop[], by: Parameters<typeof rankShops>[1]) =>
  rankShops(shops, by).map((item) => item.placeId);

describe("rankShops", () => {
  it("trusts 4.6 from 300 people over 5.0 from 2", () => {
    const shops = [shop("few", { rating: 5, reviews: 2 }), shop("many", { rating: 4.6, reviews: 300 })];
    expect(order(shops, "best")).toEqual(["many", "few"]);
  });

  it("prefers the nearer of two equal shops", () => {
    expect(order([shop("far", { distanceKm: 6 }), shop("near")], "best")).toEqual(["near", "far"]);
  });

  it("puts unrated shops last by rating", () => {
    const shops = [shop("none", { rating: null, reviews: 0 }), shop("low", { rating: 2 })];
    expect(order(shops, "rating")).toEqual(["low", "none"]);
  });

  it("sorts by distance and by reviews without changing the original list", () => {
    const shops = [shop("a", { distanceKm: 3, reviews: 9 }), shop("b", { distanceKm: 1, reviews: 5 })];
    expect(order(shops, "distance")).toEqual(["b", "a"]);
    expect(order(shops, "reviews")).toEqual(["a", "b"]);
    expect(shops.map((item) => item.placeId)).toEqual(["a", "b"]);
  });
});
