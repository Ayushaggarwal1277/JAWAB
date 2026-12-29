"use client";

import { useState } from "react";
import { MAX_ATTEMPTS } from "@/lib/progress";
import { rankShops, type SortBy } from "@/lib/rank";
import type { CallMode, Job, RepairRequest, Shop } from "@/lib/types";
import { within } from "@/lib/within";
import { MODE_NOTE } from "./CallBoard";
import { Pawn } from "./Pieces";

const PRESELECTED = 4;
/** Shops listed before "Show all". Enough to swap one or two of the ticked ones. */
const LISTED = 6;

const SORTS: { by: SortBy; label: string; how: string }[] = [
  {
    by: "best",
    label: "Best match",
    how: "Highest Google rating first. A rating counts for more when many people gave it, and shops further away move down a little.",
  },
  { by: "rating", label: "Rating", how: "Highest Google rating first." },
  { by: "distance", label: "Distance", how: "Nearest shop first." },
  { by: "reviews", label: "Reviews", how: "Shops with the most Google reviews first." },
];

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
  const [all, setAll] = useState(false);
  const [starting, setStarting] = useState(false);
  const [passcode, setPasscode] = useState("");
  const [problem, setProblem] = useState("");
  // Without the passcode, a demo is only a practice run.
  const running = mode === "demo" && !passcode.trim() ? "simulate" : mode;
  const full = picked.size >= MAX_ATTEMPTS;
  // The colour each shop will have on the board, in the order they are called.
  const order = shops.map((shop) => shop.placeId).filter((id) => picked.has(id));

  // Shops that started ticked stay listed however the list is sorted, so nobody is called unseen.
  const first = new Set(shops.slice(0, PRESELECTED));
  const ranked = rankShops(shops, by);
  const listed = all ? ranked : ranked.filter((shop, index) => index < LISTED || first.has(shop) || picked.has(shop.placeId));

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
        // Placing six calls that each fail slowly can take a minute and a half.
        signal: within(100),
      });
      const data: { job: Job } | { error: string } = await response.json();
      if ("job" in data) return onStarted(data.job);
      setProblem(data.error);
    } catch {
      setProblem("Couldn't reach Jawab. Check your connection and try again.");
    }
    setStarting(false);
  }

  const passcodeField = (
    <label className="passcode">
      Passcode
      <input
        type="password"
        autoComplete="off"
        disabled={starting}
        value={passcode}
        onChange={(event) => setPasscode(event.target.value)}
      />
    </label>
  );

  return (
    <section className="shops" aria-labelledby="shops-title">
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
        <p className="sort-how" role="status">
          {SORTS.find((sort) => sort.by === by)?.how}
        </p>
      </div>
      <ul className="shop-list">
        {listed.map((shop) => {
          const checked = picked.has(shop.placeId);
          return (
            <li key={shop.placeId} className={checked ? `picked seat-${order.indexOf(shop.placeId) % 4}` : ""}>
              <label className="shop">
                <span className="pick-box">
                  <input
                    type="checkbox"
                    checked={checked}
                    disabled={starting || (full && !checked)}
                    onChange={() => toggle(shop.placeId)}
                  />
                  {checked && <Pawn />}
                </span>
                <span className="shop-main">
                  <span className="shop-name">{shop.name}</span>
                  <span className="shop-address">{shop.address}</span>
                </span>
                <span className="shop-facts">
                  <span>
                    {shop.rating === null ? (
                      "No ratings yet"
                    ) : (
                      <>
                        <strong>{shop.rating.toFixed(1)}</strong> from {shop.reviews.toLocaleString("en-IN")}{" "}
                        {shop.reviews === 1 ? "review" : "reviews"}
                      </>
                    )}
                  </span>
                  <span>
                    <strong>{shop.distanceKm} km</strong> away
                  </span>
                </span>
              </label>
            </li>
          );
        })}
      </ul>
      {listed.length < shops.length && (
        <button type="button" className="plain more" onClick={() => setAll(true)}>
          Show all {shops.length} shops
        </button>
      )}
      <div className="call-terms">
        <p>
          {MODE_NOTE[running]} If a shop can&apos;t be reached, Jawab tries the next best one.
        </p>
        {mode === "live" && passcodeField}
        {mode === "demo" && (
          <details className="passcode-more">
            <summary>Have a passcode for real test calls?</summary>
            {passcodeField}
          </details>
        )}
      </div>
      <p className="attribution">Shop details from Google Maps</p>
      <div className="call-bar">
        <p className="shops-count" role="status">
          {picked.size} picked{full ? ", the most Jawab can call for one request" : ""}
        </p>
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
    </section>
  );
}
