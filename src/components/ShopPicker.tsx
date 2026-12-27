"use client";

import { useState } from "react";
import { rankShops, type SortBy } from "@/lib/rank";
import type { Shop } from "@/lib/types";

const PRESELECTED = 4;
const MAX_SELECTED = 6;

const SORTS: { by: SortBy; label: string }[] = [
  { by: "best", label: "Best match" },
  { by: "rating", label: "Rating" },
  { by: "distance", label: "Distance" },
  { by: "reviews", label: "Reviews" },
];

const bringIntoView = (section: HTMLElement | null) => section?.scrollIntoView({ block: "start" });

/** `shops` arrive best match first, and the first few start ticked. */
export function ShopPicker({ shops, area }: { shops: Shop[]; area: string }) {
  const [by, setBy] = useState<SortBy>("best");
  const [picked, setPicked] = useState(
    () => new Set(shops.slice(0, PRESELECTED).map((shop) => shop.placeId)),
  );
  const full = picked.size >= MAX_SELECTED;

  function toggle(placeId: string) {
    const next = new Set(picked);
    if (!next.delete(placeId)) next.add(placeId);
    setPicked(next);
  }

  return (
    <section ref={bringIntoView} className="shops" aria-labelledby="shops-title">
      <div className="shops-head">
        <h2 id="shops-title">
          {shops.length} {shops.length === 1 ? "shop" : "shops"} near {area}
        </h2>
        <label className="sort">
          Sort by
          <select value={by} onChange={(event) => setBy(event.target.value as SortBy)}>
            {SORTS.map((sort) => (
              <option key={sort.by} value={sort.by}>
                {sort.label}
              </option>
            ))}
          </select>
        </label>
      </div>
      <p className="shops-count" role="status">
        {picked.size} picked{full ? `, the most Jawab can call for one request` : ""}
      </p>
      <ul className="shop-list">
        {rankShops(shops, by).map((shop) => {
          const checked = picked.has(shop.placeId);
          return (
            <li key={shop.placeId}>
              <label className="shop">
                <input
                  type="checkbox"
                  checked={checked}
                  disabled={full && !checked}
                  onChange={() => toggle(shop.placeId)}
                />
                <span className="shop-main">
                  <span className="shop-name">{shop.name}</span>
                  <span className="shop-address">{shop.address}</span>
                </span>
                <span className="shop-facts">
                  <span>
                    {shop.rating === null
                      ? "No ratings yet"
                      : `${shop.rating.toFixed(1)} from ${shop.reviews.toLocaleString("en-IN")} ${shop.reviews === 1 ? "review" : "reviews"}`}
                  </span>
                  <span>{shop.distanceKm} km away</span>
                </span>
              </label>
            </li>
          );
        })}
      </ul>
      <p className="attribution">Shop details from Google Maps</p>
    </section>
  );
}
