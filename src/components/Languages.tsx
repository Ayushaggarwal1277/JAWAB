"use client";

import { useState } from "react";
import { LANGUAGES, SAMPLE_SENTENCE } from "@/lib/sample";

type Props = { busy: boolean; onUse: (text: string) => void };

/** The same request in each language, ready to try in the form. */
export function Languages({ busy, onUse }: Props) {
  const [code, setCode] = useState("ta");
  const language = LANGUAGES.find((item) => item.code === code) ?? LANGUAGES[0];

  return (
    <section id="languages" className="explore languages" aria-labelledby="languages-heading">
      <div className="explore-in">
        <h2 id="languages-heading">Ask the way you talk at home</h2>
        <div className="tongues" role="group" aria-label="Language">
          {LANGUAGES.map((item) => (
            <button
              key={item.code}
              type="button"
              lang={item.code}
              aria-pressed={item.code === code}
              onClick={() => setCode(item.code)}
            >
              {item.name}
              <span className="sr-only" lang="en"> {item.english}</span>
            </button>
          ))}
        </div>
        <div className="sentence" aria-live="polite">
          <p key={code} className="sentence-own" lang={code} dir="auto">
            {language.text}
          </p>
          <p>{SAMPLE_SENTENCE}</p>
          <p>
            Jawab gives its reason in {language.english}, {language.answers}.
          </p>
        </div>
        <button type="button" className="go" disabled={busy} onClick={() => onUse(language.text)}>
          Try this sentence
        </button>
      </div>
    </section>
  );
}
