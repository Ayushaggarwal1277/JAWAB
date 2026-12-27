import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { findShops, getShops } from "@/lib/places";
import type { RepairRequest } from "@/lib/types";

const request: RepairRequest = {
  service: "ac_repair",
  area: "Indiranagar",
  when: "tomorrow",
  budget: 800,
  notes: "",
  language: "en-IN",
};
const centre = { latitude: 12.97, longitude: 77.64 };
const place = (id: string, over: object = {}) => ({
  id,
  displayName: { text: `Shop ${id}` },
  formattedAddress: "Bengaluru",
  internationalPhoneNumber: `+91 ${id}`,
  rating: 4.5,
  userRatingCount: 10,
  location: centre,
  businessStatus: "OPERATIONAL",
  ...over,
});

function google(...replies: unknown[]) {
  const fetch = vi.fn<(url: string, init: RequestInit) => Promise<Response>>();
  for (const reply of replies) fetch.mockResolvedValueOnce(Response.json(reply));
  vi.stubGlobal("fetch", fetch);
  return fetch;
}

beforeEach(() => vi.stubEnv("GOOGLE_PLACES_API_KEY", "test-key"));
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("findShops", () => {
  it("searches around the area and measures distance from it", async () => {
    const north = { latitude: 12.98, longitude: 77.64 };
    const fetch = google({ places: [{ location: centre }] }, { places: [place("1", { location: north })] });
    expect(await findShops(request)).toEqual([
      {
        placeId: "1",
        name: "Shop 1",
        phone: "+91 1",
        rating: 4.5,
        reviews: 10,
        distanceKm: 1.1,
        address: "Bengaluru",
      },
    ]);
    const body = JSON.parse(fetch.mock.calls[1][1].body as string);
    expect(body.textQuery).toBe("home air conditioner repair service in Indiranagar");
    expect(body.locationBias.circle.center).toEqual(centre);
  });

  it("drops shops that can't be called: no phone, closed, far away, or a repeated number", async () => {
    google(
      { places: [{ location: centre }] },
      {
        places: [
          place("ok"),
          place("nophone", { internationalPhoneNumber: undefined }),
          place("closed", { businessStatus: "CLOSED_PERMANENTLY" }),
          place("far", { location: { latitude: 28.6, longitude: 77.2 } }),
          place("copy", { internationalPhoneNumber: "+91 ok" }),
        ],
      },
    );
    expect((await findShops(request)).map((shop) => shop.placeId)).toEqual(["ok"]);
  });

  it("skips showrooms and car garages when looking for AC repair", async () => {
    google(
      { places: [{ location: centre }] },
      {
        places: [
          place("garage", { types: ["car_repair", "service"] }),
          place("showroom", { types: ["electronics_store", "store"] }),
          place("ac", { types: ["general_contractor", "service"] }),
        ],
      },
    );
    expect((await findShops(request)).map((shop) => shop.placeId)).toEqual(["ac"]);
  });

  it("keeps only labelled plumbers when looking for a plumber", async () => {
    google(
      { places: [{ location: centre }] },
      { places: [place("shop", { types: ["store"] }), place("plumber", { types: ["plumber"] })] },
    );
    const shops = await findShops({ ...request, service: "plumber" });
    expect(shops.map((shop) => shop.placeId)).toEqual(["plumber"]);
  });

  it("marks a shop with no ratings as unrated", async () => {
    google(
      { places: [{ location: centre }] },
      { places: [place("1", { rating: undefined, userRatingCount: undefined })] },
    );
    expect(await findShops(request)).toMatchObject([{ rating: null, reviews: 0 }]);
  });

  it("returns nothing for an unknown area, without a second search", async () => {
    const fetch = google({});
    expect(await findShops(request)).toEqual([]);
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it("returns nothing when Google finds no shops", async () => {
    google({ places: [{ location: centre }] }, {});
    expect(await findShops(request)).toEqual([]);
  });

  it("fails loudly when Google refuses", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("quota", { status: 429 })));
    await expect(findShops(request)).rejects.toThrow("429");
  });
});

describe("getShops", () => {
  it("looks up each shop by its ID, in the order given", async () => {
    const fetch = google({ places: [{ location: centre }] }, place("a"), place("b"));
    const shops = await getShops(["a", "b"], "Indiranagar");
    expect(shops.map((shop) => shop.placeId)).toEqual(["a", "b"]);
    expect(fetch.mock.calls[1][0]).toContain("/places/a");
  });
});
