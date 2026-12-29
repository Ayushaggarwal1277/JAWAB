"use client";

import { useState } from "react";
import type { Point } from "@/lib/types";
import { within } from "@/lib/within";

export type Place = { area: string; point: Point; rough: boolean };

const ROUGH_METRES = 3_000;

/** About 100 metres: close enough to find shops without sharing an exact address. */
const blur = (degrees: number) => Math.round(degrees * 1000) / 1000;

const currentPosition = () =>
  new Promise<GeolocationPosition>((resolve, reject) =>
    navigator.geolocation.getCurrentPosition(resolve, reject, {
      enableHighAccuracy: true,
      timeout: 15_000,
      maximumAge: 60_000,
    }),
  );

function explain(error: unknown): string {
  const code = (error as Partial<GeolocationPositionError>)?.code;
  if (code === 1) {
    return "Location is blocked. Allow it in your browser settings, or type your PIN code.";
  }
  if (code === 2 || code === 3) return "I couldn't find your location. Type your PIN code instead.";
  return "Couldn't reach Jawab. Check your connection and try again.";
}

type Props = { place: Place | null; onChange: (place: Place | null) => void; disabled: boolean };

export function LocationButton({ place, onChange, disabled }: Props) {
  const [finding, setFinding] = useState(false);
  const [problem, setProblem] = useState("");

  async function find() {
    if (!navigator.geolocation) {
      setProblem("This browser can't share your location. Type your PIN code instead.");
      return;
    }
    setFinding(true);
    setProblem("");
    try {
      const { coords } = await currentPosition();
      const point = { latitude: blur(coords.latitude), longitude: blur(coords.longitude) };
      const response = await fetch("/api/locate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(point),
        signal: within(30),
      });
      const data: { area: string } | { error: string } = await response.json();
      if ("error" in data) setProblem(data.error);
      else onChange({ area: data.area, point, rough: coords.accuracy > ROUGH_METRES });
    } catch (error) {
      setProblem(explain(error));
    } finally {
      setFinding(false);
    }
  }

  return (
    <div className="where">
      {place ? (
        <p>
          <Pin />
          <span>
            Near <strong>{place.area}</strong>
            {place.rough && " (rough location: if this is wrong, remove it and type your PIN code)"}
          </span>
          <button type="button" className="link" disabled={disabled} onClick={() => onChange(null)}>
            Remove<span className="sr-only"> my location</span>
          </button>
        </p>
      ) : (
        <button type="button" className="locate" disabled={disabled || finding} onClick={find}>
          <Pin />
          {finding ? "Finding you…" : "Use my location"}
        </button>
      )}
      <p role="status" className={problem ? "where-problem" : "sr-only"}>
        {problem || (place ? `Searching near ${place.area}` : "")}
      </p>
    </div>
  );
}

function Pin() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <path d="M12 21c4.5-4.6 7-8 7-11.2A7 7 0 0 0 5 9.8C5 13 7.5 16.4 12 21Z" strokeLinejoin="round" />
      <circle cx="12" cy="9.8" r="2.5" />
    </svg>
  );
}
