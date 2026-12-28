"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { isDone } from "@/lib/progress";
import type { CallMode, Job, ParseResult, RepairRequest, Shop } from "@/lib/types";
import { CallBoard } from "./CallBoard";
import { JobSlip } from "./JobSlip";
import { LocationButton, type Place } from "./LocationButton";
import { MicButton } from "./MicButton";
import { ShopPicker } from "./ShopPicker";

const EXAMPLES = [
  { lang: "hi-Latn", text: "Indiranagar mein AC thanda nahi kar raha, kal subah chahiye, 800 tak" },
  { lang: "hi", text: "करोल बाग दिल्ली में परसों सुबह इलेक्ट्रीशियन चाहिए, स्विच खराब है" },
  { lang: "ta", text: "நாளைக்கு அண்ணா நகர்ல ஏசி ரிப்பேர் வேணும்" },
  { lang: "en", text: "Plumber in Andheri West this evening, the kitchen tap is leaking" },
];

type Message = { kind: "question" | "error"; text: string };
type Search =
  | { status: "idle" }
  | { status: "searching" }
  | { status: "done"; shops: Shop[]; mode: CallMode; message: string };

async function post<T>(path: string, body: object): Promise<T | { error: string }> {
  const response = await fetch(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  return response.json();
}

/** The request being called is kept in the address, so a reload or a dropped tab can pick it up again. */
function rememberJob(id: string | null) {
  const url = new URL(window.location.href);
  if (id) url.searchParams.set("job", id);
  else url.searchParams.delete("job");
  window.history.replaceState(null, "", url);
}

async function restoreJob(id: string): Promise<{ job: Job; shops: Shop[] } | null> {
  const path = `/api/jobs/${encodeURIComponent(id)}`;
  const [found, details] = await Promise.all([
    fetch(path).then((response) => response.json() as Promise<{ job?: Job }>),
    // The answers are still worth showing when the shops' names can't be loaded.
    fetch(`${path}/shops`)
      .then((response) => response.json() as Promise<{ shops?: Shop[] }>)
      .catch(() => ({ shops: undefined })),
  ]);
  return found.job ? { job: found.job, shops: details.shops ?? [] } : null;
}

const never = () => () => {};

export function RequestDesk() {
  const [text, setText] = useState("");
  const [request, setRequest] = useState<RepairRequest | null>(null);
  const [message, setMessage] = useState<Message | null>(null);
  const [reading, setReading] = useState(false);
  const [place, setPlace] = useState<Place | null>(null);
  const [search, setSearch] = useState<Search>({ status: "idle" });
  const [job, setJob] = useState<Job | null>(null);
  const calling = job !== null && !isDone(job);
  const [speaking, setSpeaking] = useState(false);
  const [restoring, setRestoring] = useState(false);
  // False until the page's code is running. Submitting before that would reload the page.
  const loaded = useSyncExternalStore(never, () => true, () => false);
  const busy = restoring || speaking || reading || search.status === "searching" || calling;
  const box = useRef<HTMLTextAreaElement>(null);
  const slip = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get("job");
    async function start() {
      // Anything typed while the page was still loading.
      const typed = box.current?.value;
      if (typed) setText(typed);
      if (!id) return;
      setRestoring(true);
      try {
        const found = await restoreJob(id);
        if (found) {
          setRequest(found.job.request);
          setSearch({ status: "done", shops: found.shops, mode: found.job.mode, message: "" });
          setJob(found.job);
        } else {
          rememberJob(null);
          setMessage({ kind: "question", text: "Your last request has expired. Start a new one." });
        }
      } catch {
        setMessage({ kind: "error", text: "Couldn't load your last request. Reload the page to try again." });
      }
      setRestoring(false);
    }
    void start();
  }, []);

  async function submit() {
    if (busy) return;
    if (!text.trim()) {
      setMessage({ kind: "question", text: "What do you need repaired, and where?" });
      box.current?.focus();
      return;
    }
    setReading(true);
    setMessage(null);
    setRequest(null);
    setSearch({ status: "idle" });
    setJob(null);
    rememberJob(null);
    let ready: RepairRequest | null = null;
    // On phones the slip is below the button, so bring it into view.
    slip.current?.scrollIntoView({ block: "nearest" });
    try {
      const data = await post<ParseResult>("/api/parse", { text, nearby: place?.area });
      if ("error" in data) {
        setMessage({ kind: "error", text: data.error });
      } else if (data.ok) {
        ready = data.request;
        setRequest(ready);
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
    if (ready) await findShops(ready);
  }

  async function findShops(ready: RepairRequest) {
    setSearch({ status: "searching" });
    // A different area named in the sentence wins over the person's own location.
    const from = place && ready.area === place.area ? place.point : undefined;
    try {
      const data = await post<{ shops: Shop[]; mode?: CallMode; message?: string }>("/api/search", {
        ...ready,
        from,
      });
      const mode = "mode" in data && data.mode ? data.mode : "simulate";
      if ("error" in data) setSearch({ status: "done", shops: [], mode, message: data.error });
      else setSearch({ status: "done", shops: data.shops, mode, message: data.message ?? "" });
    } catch {
      setSearch({
        status: "done",
        shops: [],
        mode: "simulate",
        message: "Couldn't reach Jawab. Check your connection and try again.",
      });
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
          Say it your way, in any Indian language. Name your area or use your location.
        </p>
        <textarea
          id="request"
          ref={box}
          rows={3}
          dir="auto"
          maxLength={500}
          value={text}
          readOnly={busy}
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
        <MicButton
          disabled={busy && !speaking}
          onActive={setSpeaking}
          onText={(spoken) => {
            setText(spoken);
            setMessage({ kind: "question", text: "Check what I heard, then find shops." });
            box.current?.focus();
          }}
        />
        <LocationButton place={place} onChange={setPlace} disabled={busy} />
        <p id="request-message" role="status" className={message ? `message ${message.kind}` : ""}>
          {message?.text}
        </p>
        <button type={loaded ? "submit" : "button"} className="go" disabled={busy}>
          {restoring ? "Loading your request…" : reading ? "Reading…" : calling ? "Calling shops…" : search.status === "searching" ? "Finding shops…" : "Find shops"}
        </button>
      </form>
      <div ref={slip} className="slip-place">
        <JobSlip request={request} reading={reading} />
      </div>
      {search.status !== "idle" && (
        <div className="results">
          {search.status === "searching" ? (
            <p role="status" className="results-note">
              Looking for shops near {request?.area}…
            </p>
          ) : job ? (
            <CallBoard job={job} shops={search.shops} onUpdate={setJob} />
          ) : search.shops.length && request ? (
            <ShopPicker
              shops={search.shops}
              request={request}
              mode={search.mode}
              onStarted={(started) => {
                setJob(started);
                rememberJob(started.id);
              }}
            />
          ) : (
            <p role="status" className="results-note">
              {search.message}
            </p>
          )}
        </div>
      )}
      <section className="tries">
        <h2 className="try">Or try one of these</h2>
        <ul className="examples">
          {EXAMPLES.map((example) => (
            <li key={example.lang}>
              <button
                type="button"
                lang={example.lang}
                disabled={busy}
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
