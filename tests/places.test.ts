import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MemoryKv } from "@/lib/memory-kv";
import { findShops, getShops, nameArea } from "@/lib/places";
import { createStore } from "@/lib/store";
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

const shared = globalThis as typeof globalThis & { jawabKv?: MemoryKv };
beforeEach(() => {
  vi.stubEnv("GOOGLE_PLACES_API_KEY", "test-key");
  shared.jawabKv = new MemoryKv();
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("a PIN code asked about before", () => {
  const withPin = { ...request, pincode: "560038" };
  const pin = { places: [{ location: centre, types: ["postal_code"] }] };

  it("costs one Google request the second time, and finds the same shops", async () => {
    const fetch = google(pin, { places: [place("1")] }, { places: [place("1")] });
    const before = await findShops(withPin);
    expect(await findShops(withPin)).toEqual(before);
    expect(before).toHaveLength(1);
    expect(fetch).toHaveBeenCalledTimes(3);
    expect(JSON.parse(fetch.mock.calls[2][1].body as string).locationBias.circle.center).toEqual(centre);
  });
  it("is kept with an expiry, and holds nothing but its place", async () => {
    google(pin, { places: [] });
    await findShops(withPin);
    expect(shared.jawabKv!.keysWithoutExpiry()).toEqual([]);
    expect(await shared.jawabKv!.hgetall("pin:560038")).toEqual({ latitude: "12.97", longitude: "77.64" });
  });
  it("isn't remembered when Google doesn't know it", async () => {
    google({ places: [{ location: centre, types: ["locality"] }] });
    expect(await findShops(withPin)).toEqual([]);
    expect(await createStore(shared.jawabKv!).getPin("560038")).toBeNull();
  });
  it("still works when the database is down", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.spyOn(shared.jawabKv!, "hgetall").mockRejectedValue(new Error("down"));
    vi.spyOn(shared.jawabKv!, "hset").mockRejectedValue(new Error("down"));
    google(pin, { places: [place("1")] });
    expect(await findShops(withPin)).toHaveLength(1);
  });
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

  const plumber = { ...request, service: "plumber" as const };
  const trade = (id: string, primaryType: string) =>
    place(id, { primaryType, types: ["plumber", "electrician"] });

  it("leaves out an electrician who also lists plumbing", async () => {
    google(
      { places: [{ location: centre }] },
      { places: [trade("electrician", "electrician"), trade("plumber", "plumber")] },
    );
    expect((await findShops(plumber)).map((shop) => shop.placeId)).toEqual(["plumber"]);
  });

  it("offers shops that list plumbing when none has it as the main trade", async () => {
    google(
      { places: [{ location: centre }] },
      { places: [trade("both", "electrician"), place("tiles", { types: ["store"] })] },
    );
    expect((await findShops(plumber)).map((shop) => shop.placeId)).toEqual(["both"]);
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

describe("telling apart areas with the same name", () => {
  const sent = (fetch: ReturnType<typeof google>, call: number) => JSON.parse(fetch.mock.calls[call][1].body as string);

  it("searches around the PIN code, not the area's name", async () => {
    const fetch = google({ places: [{ location: centre, types: ["postal_code"] }] }, { places: [place("1")] });
    expect(await findShops({ ...request, pincode: "560038" })).toHaveLength(1);
    expect(sent(fetch, 0).textQuery).toBe("560038, India");
    expect(sent(fetch, 1).textQuery).toBe("home air conditioner repair service in Indiranagar, 560038");
  });

  it("finds nothing for a PIN code that doesn't exist", async () => {
    const fetch = google({ places: [{ location: centre, types: ["locality"] }] });
    expect(await findShops({ ...request, pincode: "999999" })).toEqual([]);
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it("takes the nearest area of that name when the person shared their location", async () => {
    const fetch = google({ places: [{ location: centre }] }, { places: [place("1")] });
    await findShops(request, { near: centre });
    expect(sent(fetch, 0).locationBias.circle.center).toEqual(centre);
  });
});

describe("searching from the person's own location", () => {
  it("skips the area lookup and measures from where they are", async () => {
    const fetch = google({ places: [place("1")] });
    expect(await findShops(request, { from: centre })).toMatchObject([{ placeId: "1", distanceKm: 0 }]);
    expect(fetch).toHaveBeenCalledTimes(1);
    const body = JSON.parse(fetch.mock.calls[0][1].body as string);
    expect(body.locationBias.circle.center).toEqual(centre);
  });
});

describe("keeping shops near", () => {
  const at = (id: string, latitude: number) => place(id, { location: { latitude, longitude: 77.64 } });

  it("leaves out shops beyond 5 km when enough are closer", async () => {
    google({ places: [at("far", 13.05), at("1", 12.97), at("2", 12.97), at("3", 12.97), at("4", 12.97)] });
    const ids = (await findShops(request, { from: centre })).map((shop) => shop.placeId);
    expect(ids).toEqual(["1", "2", "3", "4"]);
  });

  it("keeps them when few are closer", async () => {
    google({ places: [at("far", 13.05), at("1", 12.97)] });
    expect(await findShops(request, { from: centre })).toHaveLength(2);
  });
});

describe("nameArea", () => {
  const part = (longText: string, ...types: string[]) => ({ longText, types });

  it("names the locality and city", async () => {
    google({
      places: [
        {
          addressComponents: [
            part("HAL 2nd Stage", "sublocality_level_3", "sublocality"),
            part("Indiranagar", "sublocality_level_1", "sublocality"),
            part("Bengaluru", "locality"),
          ],
        },
      ],
    });
    expect(await nameArea(centre)).toBe("Indiranagar, Bengaluru");
  });

  it("uses the town alone when there is no locality", async () => {
    google({ places: [{ addressComponents: [part("Karjat", "locality")] }] });
    expect(await nameArea(centre)).toBe("Karjat");
  });

  it("returns null when nothing is around", async () => {
    google({});
    expect(await nameArea(centre)).toBeNull();
  });
});

describe("getShops", () => {
  it("looks up each shop by its ID, in the order given", async () => {
    const fetch = google(place("a"), place("b"), { places: [{ location: centre }] });
    const shops = await getShops(["a", "b"], request);
    expect(shops.map((shop) => shop.placeId)).toEqual(["a", "b"]);
    expect(fetch.mock.calls[0][0]).toContain("/places/a");
  });

  it("measures from the area of that name nearest to the shops", async () => {
    const fetch = google(place("a"), { places: [{ location: centre }] });
    await getShops(["a"], request);
    const body = JSON.parse(fetch.mock.calls[1][1].body as string);
    expect(body).toMatchObject({ textQuery: "Indiranagar", locationBias: { circle: { center: centre } } });
  });
});
