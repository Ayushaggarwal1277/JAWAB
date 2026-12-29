import { fullArea } from "./format";
import { store } from "./store";
import type { Point, RepairRequest, Service, Shop } from "./types";

const API = "https://places.googleapis.com/v1";
const SEARCH_RADIUS_M = 5_000;
const CITY_RADIUS_M = 50_000;
const NEAR_KM = 5;
const MAX_DISTANCE_KM = 20;
const ENOUGH_SHOPS = 4;
const SHOP_FIELDS = [
  "id",
  "displayName",
  "formattedAddress",
  "internationalPhoneNumber",
  "rating",
  "userRatingCount",
  "location",
  "businessStatus",
  "types",
  "primaryType",
];

const QUERIES: Record<Service, string> = {
  ac_repair: "home air conditioner repair service",
  electrician: "electrician",
  plumber: "plumber",
};

// Searches also return showrooms, car AC garages and the like, which shouldn't be called.
const NOT_HOME_AC = new Set(["car_repair", "electronics_store", "cell_phone_store"]);

/**
 * Google labels electricians and plumbers, but has no label for AC repair. Many electricians also
 * list plumbing, so shops are kept by main trade unless nobody nearby has it as theirs.
 */
function doTheJob(service: Service, places: Place[]): Place[] {
  if (service === "ac_repair") {
    return places.filter((place) => !place.types?.some((type) => NOT_HOME_AC.has(type)));
  }
  const specialists = places.filter((place) => place.primaryType === service);
  return specialists.length
    ? specialists
    : places.filter((place) => place.types?.includes(service));
}

type Place = {
  id: string;
  displayName?: { text: string };
  formattedAddress?: string;
  internationalPhoneNumber?: string;
  rating?: number;
  userRatingCount?: number;
  location?: Point;
  businessStatus?: string;
  types?: string[];
  primaryType?: string;
  addressComponents?: { longText: string; types?: string[] }[];
};

async function google<T>(path: string, fields: string[], body?: object): Promise<T> {
  const key = process.env.GOOGLE_PLACES_API_KEY;
  if (!key) throw new Error("GOOGLE_PLACES_API_KEY is not set");
  const response = await fetch(`${API}/${path}`, {
    method: body ? "POST" : "GET",
    headers: {
      "Content-Type": "application/json",
      "X-Goog-Api-Key": key,
      "X-Goog-FieldMask": fields.join(","),
    },
    body: body && JSON.stringify(body),
    signal: AbortSignal.timeout(10_000),
  });
  if (!response.ok) {
    throw new Error(`Google Places returned ${response.status}: ${await response.text()}`);
  }
  return response.json() as Promise<T>;
}

async function searchText(fields: string[], body: object): Promise<Place[]> {
  const reply = await google<{ places?: Place[] }>(
    "places:searchText",
    fields.map((field) => `places.${field}`),
    { regionCode: "IN", ...body },
  );
  return reply.places ?? [];
}

/** Null when Google doesn't know the PIN code. A database problem only costs the extra request. */
async function locatePin(pincode: string): Promise<Point | null> {
  const known = await store().getPin(pincode).catch(() => null);
  if (known) return known;
  const [match] = await searchText(["location", "types"], { textQuery: `${pincode}, India`, pageSize: 1 });
  if (!match?.location || !match.types?.includes("postal_code")) return null;
  const { latitude, longitude } = match.location;
  await store().savePin(pincode, { latitude, longitude }).catch((error) => console.error("PIN code not saved", error));
  return { latitude, longitude };
}

type Where = Pick<RepairRequest, "area" | "pincode">;

/**
 * Many cities have an Indiranagar, so a PIN code decides when there is one. Without it, the area
 * nearest to `near` is taken.
 */
async function locate({ area, pincode }: Where, near?: Point): Promise<Point | null> {
  if (pincode) return locatePin(pincode);
  const [match] = await searchText(["location"], {
    textQuery: area,
    pageSize: 1,
    locationBias: near && { circle: { center: near, radius: CITY_RADIUS_M } },
  });
  return match?.location ?? null;
}

function kmBetween(a: Point, b: Point): number {
  const rad = (degrees: number) => (degrees * Math.PI) / 180;
  const h =
    Math.sin(rad(b.latitude - a.latitude) / 2) ** 2 +
    Math.cos(rad(a.latitude)) *
      Math.cos(rad(b.latitude)) *
      Math.sin(rad(b.longitude - a.longitude) / 2) ** 2;
  return Math.round(2 * 6371 * Math.asin(Math.sqrt(h)) * 10) / 10;
}

/** Null when the shop can't be called or its distance can't be known. */
function toShop(place: Place, from: Point): Shop | null {
  if (!place.internationalPhoneNumber || !place.location) return null;
  if (place.businessStatus && place.businessStatus !== "OPERATIONAL") return null;
  return {
    placeId: place.id,
    name: place.displayName?.text ?? "Unnamed shop",
    phone: place.internationalPhoneNumber,
    rating: place.rating ?? null,
    reviews: place.userRatingCount ?? 0,
    distanceKm: kmBetween(from, place.location),
    address: place.formattedAddress ?? "",
  };
}

/** The name people would use for a spot, such as "Indiranagar, Bengaluru". Null if unknown. */
export async function nameArea(point: Point): Promise<string | null> {
  const { places } = await google<{ places?: Place[] }>(
    "places:searchNearby",
    ["places.addressComponents"],
    {
      languageCode: "en",
      maxResultCount: 1,
      rankPreference: "DISTANCE",
      locationRestriction: { circle: { center: point, radius: 2_000 } },
    },
  );
  const parts = places?.[0]?.addressComponents ?? [];
  const named = (type: string) => parts.find((part) => part.types?.includes(type))?.longText;
  const locality = named("sublocality_level_1") ?? named("sublocality") ?? named("neighborhood");
  const names = [locality, named("locality")].filter((name) => name !== undefined);
  return [...new Set(names)].join(", ") || null;
}

/** `from` is where the person is. `near` is also that, when they asked about another area. */
type Position = { from?: Point; near?: Point };

/**
 * Shops that can be called, near the person's own location or else the requested area.
 * Uses one Google search, plus one to find the area unless its PIN code was asked about lately.
 */
export async function findShops(request: RepairRequest, { from, near }: Position = {}): Promise<Shop[]> {
  const centre = from ?? (await locate(request, near));
  if (!centre) return [];
  const places = await searchText(SHOP_FIELDS, {
    textQuery: `${QUERIES[request.service]} in ${fullArea(request)}`,
    pageSize: 20,
    locationBias: { circle: { center: centre, radius: SEARCH_RADIUS_M } },
  });
  // One owner may list several shops under one number. Keep the first, so nobody is called twice.
  const byPhone = new Map<string, Shop>();
  for (const place of doTheJob(request.service, places)) {
    const shop = toShop(place, centre);
    if (shop && shop.distanceKm <= MAX_DISTANCE_KM && !byPhone.has(shop.phone)) {
      byPhone.set(shop.phone, shop);
    }
  }
  const shops = [...byPhone.values()];
  const closest = shops.filter((shop) => shop.distanceKm <= NEAR_KM);
  return closest.length >= ENOUGH_SHOPS ? closest : shops;
}

/** The number to dial for a shop, looked up at call time and never stored. */
export async function getPhone(placeId: string): Promise<string> {
  const place = await google<Place>(`places/${encodeURIComponent(placeId)}`, [
    "internationalPhoneNumber",
  ]);
  if (!place.internationalPhoneNumber) throw new Error("This shop has no phone number");
  return place.internationalPhoneNumber;
}

/** Fresh details for known shops, because Google content other than IDs may not be stored. */
export async function getShops(placeIds: string[], where: Where): Promise<Shop[]> {
  const places = await Promise.all(
    placeIds.map((id) => google<Place>(`places/${encodeURIComponent(id)}`, SHOP_FIELDS)),
  );
  const centre = await locate(where, places.find((place) => place.location)?.location);
  if (!centre) return [];
  return places.map((place) => toShop(place, centre)).filter((shop) => shop !== null);
}
