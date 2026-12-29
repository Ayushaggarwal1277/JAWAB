"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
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

/** What is happening at this moment of the round, in words. */
function tell(seats: SeatView[]): { title: string; text: string } {
  const best = seats.find((seat) => seat.best);
  if (best) return { title: `Best fit: ${best.call.shop}`, text: `${best.call.headline}. ${best.call.detail}.` };
  const ringing = seats.filter((seat) => seat.status === "calling").length;
  const answered = seats.filter((seat) => seat.status === "answered").length;
  if (ringing) return { title: `Ringing ${ringing} ${ringing === 1 ? "shop" : "shops"}`, text: `${answered} of 4 answered` };
  return answered
    ? { title: "Comparing the answers", text: "All 4 answered" }
    : { title: "Four shops picked", text: "Jawab starts ringing them" };
}

/** A made-up request going round the board, one phone call in each corner. */
export function SampleRound() {
  const [beat, setBeat] = useState(0);
  const [paused, setPaused] = useState(false);
  const calm = useSyncExternalStore(watchMotion, () => window.matchMedia(REDUCED).matches, () => false);
  const over = calm || beat >= LAST_BEAT;
  const running = !paused && !over;

  useEffect(() => {
    if (!running) return;
    const timer = setInterval(() => setBeat((now) => Math.min(now + 1, LAST_BEAT)), BEAT_MS);
    return () => clearInterval(timer);
  }, [running]);

  const seats = seatsAt(over ? LAST_BEAT : beat);
  const { title, text } = tell(seats);

  function control() {
    if (over) {
      setBeat(0);
      setPaused(false);
    } else setPaused(!paused);
  }

  return (
    <div className="board">
      <div className="home">
        <div className="home-in">
          <h1>Watch Jawab ring four shops</h1>
          <p className="ask-help">This round is made up, and so are the shops. Each pawn is one phone call.</p>
          <p className="said" lang="hi-Latn">
            “AC thanda nahi kar raha, Indiranagar, kal subah”
          </p>
          <div className="moment seat-0">
            {over ? <Pawn crown /> : <Handset />}
            <p>
              <strong>{title}</strong>
              {text}
            </p>
            {!calm && (
              <button type="button" className="plain" onClick={control}>
                {over ? "Play again" : paused ? "Play" : "Pause"}
              </button>
            )}
          </div>
        </div>
      </div>

      <section className="corners" aria-label="The four sample shops">
        {seats.map((seat, index) => (
          <Corner key={index} index={index} seat={seat} />
        ))}
        <p className="aisle aisle-left">
          <Star />
          Each pawn is a shop
        </p>
        <p className="aisle aisle-right">All made up</p>
      </section>
    </div>
  );
}

function Corner({ index, seat }: { index: number; seat: SeatView }) {
  const { call, status, at, best } = seat;
  const out = status === "calling" || status === "answered";
  const done = status !== "queued" && status !== "calling";
  return (
    <>
      <div className={`yard yard-${index} seat-${index}`}>
        <div className="yard-card">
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
      </div>
      <div className={`lane lane-${index} seat-${index}`} aria-hidden="true">
        {out && (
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
