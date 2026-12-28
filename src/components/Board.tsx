"use client";

import { type ReactNode, useEffect, useState, useSyncExternalStore } from "react";
import { STATUS } from "@/lib/format";
import { LANE, LAST_BEAT, seatsAt, type SeatView } from "@/lib/sample";
import { Handset, Pawn, Star, Tick } from "./Pieces";

const BEAT_MS = 520;
const REDUCED = "(prefers-reduced-motion: reduce)";

function watchMotion(onChange: () => void) {
  const query = window.matchMedia(REDUCED);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

type Props = {
  /** The request form, which sits on the home square. */
  children: ReactNode;
  /** True once a real request is under way, so the sample shops can't be mistaken for real ones. */
  resting: boolean;
};

/**
 * The first screen: the request form in the middle, and a sample round playing in the corners.
 * The corners are only a picture. When they had links, visitors clicked them instead of the form.
 */
export function Board({ children, resting }: Props) {
  const [beat, setBeat] = useState(0);
  const [paused, setPaused] = useState(false);
  const calm = useSyncExternalStore(watchMotion, () => window.matchMedia(REDUCED).matches, () => false);
  const over = calm || beat >= LAST_BEAT;
  const running = !resting && !paused && !over;

  useEffect(() => {
    if (!running) return;
    const timer = setInterval(() => setBeat((now) => Math.min(now + 1, LAST_BEAT)), BEAT_MS);
    return () => clearInterval(timer);
  }, [running]);

  const seats = seatsAt(resting ? 0 : over ? LAST_BEAT : beat);
  const answered = seats.filter((seat) => seat.status === "answered").length;

  function control() {
    if (over) {
      setBeat(0);
      setPaused(false);
    } else setPaused(!paused);
  }

  return (
    <div className="board">
      <header className="board-top">
        <p className="logo">
          <span lang="hi">जवाब</span> Jawab
        </p>
        <nav aria-label="Explore">
          <a href="#sample-call">Sample call</a>
          <a href="#inside">How it works</a>
          <a href="#languages">Languages</a>
        </nav>
      </header>

      <div className="home">
        <div className="home-in">{children}</div>
      </div>

      <section className="sample" aria-label="A sample round">
        {seats.map((seat, index) => (
          <Corner key={index} index={index} seat={seat} resting={resting} />
        ))}
        <p className="aisle aisle-left">
          <Star />
          {resting ? "Your shops are below" : "Sample: each pawn is a shop"}
        </p>
        <div className="aisle aisle-right">
          {!resting && (
            <>
              <span>{over ? "Best fit: Cool Kaka" : `${answered} of 4 answered`}</span>
              {!calm && (
                <button type="button" onClick={control}>
                  {over ? "Play again" : paused ? "Play" : "Pause"}
                </button>
              )}
            </>
          )}
        </div>
      </section>
    </div>
  );
}

type CornerProps = { index: number; seat: SeatView; resting: boolean };

function Corner({ index, seat, resting }: CornerProps) {
  const { call, status, at, best } = seat;
  const out = status === "calling" || status === "answered";
  const done = !resting && status !== "queued" && status !== "calling";
  return (
    <>
      <div className={`yard yard-${index} seat-${index}`}>
        {resting ? (
          <div className="yard-rest">
            {[0, 1, 2, 3].map((spot) => (
              <span key={spot} className="spot">
                <Pawn />
              </span>
            ))}
          </div>
        ) : (
          <div className={`yard-card ${status}`}>
            <span className={`spot ${out && !best ? "lit" : ""}`}>
              {status === "calling" ? (
                <Handset />
              ) : status === "answered" && !best ? (
                <Tick />
              ) : (
                <Pawn hollow={status === "no_answer"} crown={best} />
              )}
            </span>
            <h2>{call.shop}</h2>
            <p className="yard-says">{done ? call.headline : STATUS[status]}</p>
            <p className="yard-detail">{done ? call.detail : `${call.km} km away`}</p>
            <p className="yard-sample">Sample shop</p>
          </div>
        )}
      </div>
      <div className={`lane lane-${index} seat-${index}`} aria-hidden="true">
        {!resting && out && (
          <span className="walker" style={{ "--left": LANE - at } as React.CSSProperties}>
            <span key={`${call.id}-${at}`} className={status === "calling" ? "hop" : best ? "win" : "land"}>
              <Pawn crown={best} />
            </span>
          </span>
        )}
      </div>
    </>
  );
}
