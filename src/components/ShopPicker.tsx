"use client";

import { useState } from "react";
import { MAX_ATTEMPTS } from "@/lib/progress";
import { rankShops, type SortBy } from "@/lib/rank";
import type { CallMode, Job, RepairRequest, Shop } from "@/lib/types";
import { MODE_NOTE } from "./CallBoard";

const PRESELECTED = 4;

const SORTS: { by: SortBy; label: string }[] = [
  { by: "best", label: "Best match" },
  { by: "rating", label: "Rating" },
  { by: "distance", label: "Distance" },
  { by: "reviews", label: "Reviews" },
];

const bringIntoView = (section: HTMLElement | null) => section?.scrollIntoView({ block: "start" });

type Props = {
  shops: Shop[];
  request: RepairRequest;
  mode: CallMode;
  onStarted: (job: Job) => void;
};

/** `shops` arrive best match first, and the first few start ticked. */
export function ShopPicker({ shops, request, mode, onStarted }: Props) {
  const [by, setBy] = useState<SortBy>("best");
  const [picked, setPicked] = useState(
    () => new Set(shops.slice(0, PRESELECTED).map((shop) => shop.placeId)),
  );
  const [starting, setStarting] = useState(false);
  const [passcode, setPasscode] = useState("");
  const [problem, setProblem] = useState("");
  // Without the passcode, a demo is only a practice run.
  const running = mode === "demo" && !passcode.trim() ? "simulate" : mode;
  const full = picked.size >= MAX_ATTEMPTS;

  function toggle(placeId: string) {
    const next = new Set(picked);
    if (!next.delete(placeId)) next.add(placeId);
    setPicked(next);
  }

  async function call() {
    setStarting(true);
    setProblem("");
    // Shops that started ticked and were unticked are ones the person doesn't want called.
    const refused = new Set(shops.slice(0, PRESELECTED).map((shop) => shop.placeId));
    const ids = shops.map((shop) => shop.placeId);
    try {
      const response = await fetch("/api/jobs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          request,
          picks: ids.filter((id) => picked.has(id)),
          backups: ids.filter((id) => !picked.has(id) && !refused.has(id)),
          passcode,
        }),
      });
      const data: { job: Job } | { error: string } = await response.json();
      if ("job" in data) return onStarted(data.job);
      setProblem(data.error);
    } catch {
      setProblem("Couldn't reach Jawab. Check your connection and try again.");
    }
    setStarting(false);
  }

  return (
    <section ref={bringIntoView} className="shops" aria-labelledby="shops-title">
      <div className="shops-head">
        <h2 id="shops-title">
          {shops.length} {shops.length === 1 ? "shop" : "shops"} near {request.area}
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
                  disabled={starting || (full && !checked)}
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
      <div className="call-bar">
        <p>
          {MODE_NOTE[running]} If a shop can&apos;t be reached, Jawab tries the next best one.
        </p>
        {mode !== "simulate" && (
          <label className="passcode">
            {mode === "live" ? "Passcode" : "Passcode for real test calls (optional)"}
            <input
              type="password"
              autoComplete="off"
              disabled={starting}
              value={passcode}
              onChange={(event) => setPasscode(event.target.value)}
            />
          </label>
        )}
        <p role="status" className={problem ? "call-problem" : "sr-only"}>
          {problem}
        </p>
        <button type="button" className="go" disabled={starting || !picked.size} onClick={call}>
          {starting
            ? "Starting calls…"
            : picked.size
              ? `Call ${picked.size === 1 ? "this shop" : `these ${picked.size} shops`}`
              : "Pick a shop to call"}
        </button>
      </div>
      <p className="attribution">Shop details from Google Maps</p>
    </section>
  );
}
