"use client";

import { type ReactNode, useState } from "react";
import { BEST, SAMPLE_CALLS } from "@/lib/sample";
import { Pawn } from "./Pieces";

const scored = SAMPLE_CALLS.filter((call) => call.score !== undefined).sort((a, b) => b.score! - a.score!);

const STEPS: { name: string; by: string; does: string; shows: ReactNode }[] = [
  {
    name: "Hear",
    by: "Saaras v4",
    does: "You speak, and Saaras turns the recording into text you can still change.",
    shows: <p className="said" lang="hi-Latn">“AC thanda nahi kar raha, Indiranagar, kal subah”</p>,
  },
  {
    name: "Read",
    by: "Sarvam 105B",
    does: "105B picks out the facts. If the repair or the area is missing, Jawab asks you.",
    shows: (
      <dl className="facts">
        <div><dt>Service</dt><dd>AC repair</dd></div>
        <div><dt>Area</dt><dd>Indiranagar</dd></div>
        <div><dt>When</dt><dd>Tomorrow morning</dd></div>
        <div><dt>Budget</dt><dd>Not given</dd></div>
      </dl>
    ),
  },
  {
    name: "Find",
    by: "Google Maps",
    does: "Jawab looks up shops nearby and ranks them by rating, number of reviews and distance.",
    shows: (
      <ol className="ranked">
        {[...SAMPLE_CALLS].sort((a, b) => a.starts - b.starts).slice(0, 4).map((call) => (
          <li key={call.id} className={`seat-${call.seat}`}><Pawn /> {call.shop} <span>{call.km} km</span></li>
        ))}
      </ol>
    ),
  },
  {
    name: "Ring",
    by: "Sarvam Voice Agents",
    does: "The voice agent phones up to four shops at once and asks each one the same three things.",
    shows: (
      <ul className="asked">
        <li>Can someone come, and when?</li>
        <li>What is the visit charge?</li>
        <li>Roughly what will the repair cost?</li>
      </ul>
    ),
  },
  {
    name: "Compare",
    by: "Sarvam Prism",
    does: "Prism judges how likely each shop's answers are to meet your request. These scores are examples.",
    shows: (
      <ol className="ranked">
        {scored.map((call) => (
          <li key={call.id} className={`seat-${call.seat}`}><Pawn crown={call.id === BEST} /> {call.shop} <span>{call.score}%</span></li>
        ))}
      </ol>
    ),
  },
  {
    name: "Answer",
    by: "Sarvam Translate and Bulbul v4 Flash",
    does: "Translate puts the reason in your language, and Bulbul reads it aloud.",
    shows: <p className="said" lang="hi">मैकेनिक कल सुबह 11 बजे आ सकता है। विज़िट चार्ज ₹300 है।</p>,
  },
];

// Which way to turn the die so that each number faces the reader.
const TURN = ["0deg, 0deg", "0deg, -90deg", "-90deg, 0deg", "90deg, 0deg", "0deg, 90deg", "0deg, 180deg"];
const PIPS = [[5], [1, 9], [1, 5, 9], [1, 3, 7, 9], [1, 3, 5, 7, 9], [1, 3, 4, 6, 7, 9]];

/** The six steps behind an answer, one for each face of a die. */
export function Inside() {
  const [step, setStep] = useState(0);
  const [rolls, setRolls] = useState(0);
  const { name, by, does, shows } = STEPS[step];
  const next = (step + 1) % STEPS.length;
  const [x, y] = TURN[step].split(", ");

  function go(to: number) {
    if (to === step) return;
    setStep(to);
    setRolls(rolls + 1);
  }

  return (
    <section id="inside" className="explore inside" aria-labelledby="inside-heading">
      <div className="explore-in">
        <h2 id="inside-heading">Six steps from your sentence to an answer</h2>
        <div className="steps" role="group" aria-label="Steps">
          {STEPS.map((item, index) => (
            <button key={item.name} type="button" aria-pressed={index === step} onClick={() => go(index)}>
              {item.name}
              {index === step && <Pawn />}
            </button>
          ))}
        </div>
        <div className="inside-play">
          <button type="button" className="die-button" onClick={() => go(next)}>
            <span className="die-stage" aria-hidden="true">
              <span
                className="die"
                style={{ transform: `rotateX(-20deg) rotateY(26deg) rotateX(${x}) rotateY(calc(${y} + ${rolls * 360}deg))` }}
              >
                {PIPS.map((pips, face) => (
                  <span key={face} className={`face face-${face + 1}`}>
                    {pips.map((pip) => (
                      <i key={pip} style={{ gridArea: `${Math.ceil(pip / 3)} / ${((pip - 1) % 3) + 1}` }} />
                    ))}
                  </span>
                ))}
              </span>
            </span>
            {step === STEPS.length - 1 ? "Start again" : `Next: ${STEPS[next].name}`}
          </button>
          <div className="step" aria-live="polite">
            <h3>{name}</h3>
            <p className="step-by">{by}</p>
            <p>{does}</p>
            <div key={step} className="step-shows">{shows}</div>
          </div>
        </div>
      </div>
    </section>
  );
}
