"use client";

import { useRef, useState } from "react";
import type { ParseResult, RepairRequest } from "@/lib/types";
import { JobSlip } from "./JobSlip";

const EXAMPLES = [
  { lang: "hi-Latn", text: "Indiranagar mein AC thanda nahi kar raha, kal subah chahiye, 800 tak" },
  { lang: "hi", text: "करोल बाग दिल्ली में परसों सुबह इलेक्ट्रीशियन चाहिए, स्विच खराब है" },
  { lang: "ta", text: "நாளைக்கு அண்ணா நகர்ல ஏசி ரிப்பேர் வேணும்" },
  { lang: "en", text: "Plumber in Andheri West this evening, the kitchen tap is leaking" },
];

type Message = { kind: "question" | "error"; text: string };

export function RequestDesk() {
  const [text, setText] = useState("");
  const [request, setRequest] = useState<RepairRequest | null>(null);
  const [message, setMessage] = useState<Message | null>(null);
  const [reading, setReading] = useState(false);
  const box = useRef<HTMLTextAreaElement>(null);
  const slip = useRef<HTMLDivElement>(null);

  async function submit() {
    if (reading) return;
    if (!text.trim()) {
      setMessage({ kind: "question", text: "What do you need repaired, and where?" });
      box.current?.focus();
      return;
    }
    setReading(true);
    setMessage(null);
    setRequest(null);
    // On phones the slip is below the button, so bring it into view.
    slip.current?.scrollIntoView({ block: "nearest" });
    try {
      const response = await fetch("/api/parse", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
      });
      const data: ParseResult | { error: string } = await response.json();
      if ("error" in data) {
        setMessage({ kind: "error", text: data.error });
      } else if (data.ok) {
        setRequest(data.request);
      } else {
        setMessage({ kind: "question", text: data.question });
        box.current?.focus();
      }
    } catch {
      setMessage({
        kind: "error",
        text: "Couldn't reach Jawab. Check your connection and try again.",
      });
    } finally {
      setReading(false);
    }
  }

  return (
    <div className="desk">
      <form
        onSubmit={(event) => {
          event.preventDefault();
          void submit();
        }}
      >
        <label htmlFor="request" className="ask">
          What needs fixing?
        </label>
        <p id="request-help" className="ask-help">
          Say it your way, in any Indian language. Include your area.
        </p>
        <textarea
          id="request"
          ref={box}
          rows={3}
          maxLength={500}
          value={text}
          readOnly={reading}
          aria-describedby="request-help request-message"
          placeholder="AC thanda nahi kar raha, Indiranagar, kal subah…"
          onChange={(event) => setText(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
              event.preventDefault();
              void submit();
            }
          }}
        />
        <p id="request-message" role="status" className={message ? `message ${message.kind}` : ""}>
          {message?.text}
        </p>
        <button type="submit" className="go" disabled={reading}>
          {reading ? "Reading…" : "Fill my slip"}
        </button>
      </form>
      <div ref={slip} className="slip-place">
        <JobSlip request={request} reading={reading} />
      </div>
      <section className="tries">
        <h2 className="try">Or try one of these</h2>
        <ul className="examples">
          {EXAMPLES.map((example) => (
            <li key={example.lang}>
              <button
                type="button"
                lang={example.lang}
                disabled={reading}
                onClick={() => {
                  setText(example.text);
                  setMessage(null);
                  box.current?.focus();
                }}
              >
                {example.text}
              </button>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
