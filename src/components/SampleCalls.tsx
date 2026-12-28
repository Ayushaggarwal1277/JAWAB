"use client";

import { useState } from "react";
import { formatAnswer, formatPrice, isGiven, STATUS } from "@/lib/format";
import { SAMPLE_CALLS } from "@/lib/sample";
import type { Answers } from "@/lib/types";
import { Pawn } from "./Pieces";

const ASKED: { key: keyof Answers; label: string; show: (value?: string) => string }[] = [
  { key: "available", label: "Can come", show: formatAnswer },
  { key: "earliest_time", label: "Earliest", show: formatAnswer },
  { key: "visit_charge", label: "Visit charge", show: formatPrice },
  { key: "price_estimate", label: "Repair price", show: formatPrice },
];

type Props = { open: string; onOpen: (id: string) => void };

/** Made-up calls to read. Tapping an answer shows which line it came from. */
export function SampleCalls({ open, onOpen }: Props) {
  const [answer, setAnswer] = useState<keyof Answers>("earliest_time");
  const call = SAMPLE_CALLS.find((item) => item.id === open) ?? SAMPLE_CALLS[0];
  const next = SAMPLE_CALLS.find((item) => item.seat === call.seat && item.starts > call.starts);

  return (
    <section id="sample-call" className="explore calls" aria-labelledby="calls-heading">
      <div className="explore-in">
        <h2 id="calls-heading">Read what Jawab says to a shop</h2>
        <p className="explore-lead">
          These calls and shops are made up. They follow the script the real agent uses: say it&apos;s an AI, ask three
          things, never book. Pick an answer to see the line it came from.
        </p>
        <div className="phone">
          <div className="phone-shops" role="group" aria-label="Pick a sample call">
            {SAMPLE_CALLS.map((item) => (
              <button
                key={item.id}
                type="button"
                className={`seat-${item.seat}`}
                aria-pressed={item.id === call.id}
                onClick={() => onOpen(item.id)}
              >
                <Pawn hollow={item.status === "no_answer"} />
                <span>
                  <strong>{item.shop}</strong>
                  <span className="shop-says">{item.status === "answered" ? item.headline : STATUS[item.status]}</span>
                </span>
              </button>
            ))}
          </div>
          <div className={`talk seat-${call.seat}`}>
            {call.turns.length ? (
              <>
                <div className="noted" role="group" aria-label="What Jawab wrote down. Pick an answer to see where it came from.">
                  {ASKED.map(({ key, label, show }) => {
                    const given = isGiven(call.answers?.[key]);
                    return (
                      <button
                        key={key}
                        type="button"
                        disabled={!given}
                        aria-pressed={given && answer === key}
                        onClick={() => setAnswer(key)}
                      >
                        <span>{label}</span>
                        <strong>{show(call.answers?.[key])}</strong>
                      </button>
                    );
                  })}
                </div>
                <ol key={call.id} className="lines">
                  {call.turns.map((turn, index) => (
                    <li key={index} className={`${turn.who} ${turn.gives?.includes(answer) ? "source" : ""}`}>
                      <strong>{turn.who === "jawab" ? "Jawab" : call.shop}</strong>
                      <p lang={turn.lang}>{turn.text}</p>
                      {turn.en && <p className="line-en">{turn.en}</p>}
                      {turn.gives?.includes(answer) && <span className="sr-only">Your picked answer came from this line.</span>}
                    </li>
                  ))}
                </ol>
              </>
            ) : (
              <div className="unanswered">
                <Pawn hollow />
                <h3>Nobody picked up</h3>
                <p>Jawab marks the shop as “No answer” and rings the next one on your list.</p>
                {next && (
                  <button type="button" className="plain" onClick={() => onOpen(next.id)}>
                    Read the call with {next.shop}
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
