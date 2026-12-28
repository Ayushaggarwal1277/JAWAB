"use client";

import { type ReactNode, useEffect, useState, useSyncExternalStore } from "react";
import { STATUS } from "@/lib/format";
import { LANE, LAST_BEAT, seatsAt, type SeatView } from "@/lib/sample";
import { Handset, Pawn, ServiceIcon, Star, Tick } from "./Pieces";

const BEAT_MS = 520;
const REDUCED = "(prefers-reduced-motion: reduce)";

const STARTERS = [
  { service: "ac_repair", label: "AC repair", lang: "hi-Latn", text: "Indiranagar mein AC thanda nahi kar raha, kal subah chahiye, 800 tak" },
  { service: "electrician", label: "Electrician", lang: "hi", text: "करोल बाग दिल्ली में परसों सुबह इलेक्ट्रीशियन चाहिए, स्विच खराब है" },
  { service: "plumber", label: "Plumber", lang: "en", text: "Plumber in Andheri West this evening, the kitchen tap is leaking" },
] as const;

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
  busy: boolean;
  onStarter: (text: string) => void;
  onOpenCall: (id: string) => void;
};

/** The first screen: the request form in the middle, and a sample round playing in the corners. */
export function Board({ children, resting, busy, onStarter, onOpenCall }: Props) {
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
          <Corner key={index} index={index} seat={seat} resting={resting} onOpenCall={onOpenCall} />
        ))}
        <p className="aisle aisle-left">
          <Star />
          {resting ? "Your shops are below" : "Sample: AC not cooling"}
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

      <div className="starters" role="group" aria-label="Start with an example">
        {STARTERS.map(({ service, label, lang, text }) => {
          const Icon = ServiceIcon[service];
          return (
            <button key={service} type="button" disabled={busy} title={text} onClick={() => onStarter(text)}>
              <Icon />
              {label}
              <span className="sr-only" lang={lang}>: {text}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

type CornerProps = { index: number; seat: SeatView; resting: boolean; onOpenCall: (id: string) => void };

function Corner({ index, seat, resting, onOpenCall }: CornerProps) {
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
            {done && (
              <a href="#sample-call" onClick={() => onOpenCall(call.id)}>
                {call.turns.length ? "Read the call" : "What happens now"}
                <span className="sr-only"> with {call.shop}</span>
              </a>
            )}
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
