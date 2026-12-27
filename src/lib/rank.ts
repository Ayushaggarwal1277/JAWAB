import type { Shop } from "./types";

export type SortBy = "best" | "rating" | "distance" | "reviews";

/** A rating counts for more when more people gave it; each kilometre costs a little. */
function matchScore(shop: Shop): number {
  const trusted = (shop.reviews * (shop.rating ?? 4) + 20 * 4) / (shop.reviews + 20);
  return trusted - 0.08 * shop.distanceKm;
}

const VALUE: Record<SortBy, (shop: Shop) => number> = {
  best: matchScore,
  rating: (shop) => shop.rating ?? 0,
  distance: (shop) => -shop.distanceKm,
  reviews: (shop) => shop.reviews,
};

export function rankShops(shops: Shop[], by: SortBy): Shop[] {
  return [...shops].sort((a, b) => VALUE[by](b) - VALUE[by](a));
}
