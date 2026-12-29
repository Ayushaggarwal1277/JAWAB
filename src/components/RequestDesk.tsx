"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { findPincode, readPincode } from "@/lib/pincode";
import { isDone } from "@/lib/progress";
import type { CallMode, Job, ParseResult, RepairRequest, Shop } from "@/lib/types";
import { within } from "@/lib/within";
import { Board } from "./Board";
import { CallBoard } from "./CallBoard";
import { LocationButton, type Place } from "./LocationButton";
import { MicButton } from "./MicButton";
import { RequestSquares } from "./RequestSquares";
import { ShopPicker } from "./ShopPicker";
import { Starters } from "./Starters";
import { type Step, TopBar, Trail } from "./TopBar";

const MAX_LENGTH = 500;
/** Six digits and the space people often put in the middle. */
const PIN_LENGTH = 7;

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
    signal: within(30),
  });
  return response.json();
}

/** The request being called is kept in the address, so a reload or a dropped tab can pick it up again. */
function rememberJob(id: string | null) {
  const url = new URL(window.location.href);
  url.searchParams.delete("say");
  url.searchParams.delete("pin");
  if (id) url.searchParams.set("job", id);
  else url.searchParams.delete("job");
  window.history.replaceState(null, "", url);
}

async function restoreJob(id: string): Promise<{ job: Job; shops: Shop[] } | null> {
  const path = `/api/jobs/${encodeURIComponent(id)}`;
  const [found, details] = await Promise.all([
    fetch(path, { signal: within(20) }).then((response) => response.json() as Promise<{ job?: Job }>),
    // The answers are still worth showing when the shops' names can't be loaded.
    fetch(`${path}/shops`, { signal: within(20) })
      .then((response) => response.json() as Promise<{ shops?: Shop[] }>)
      .catch(() => ({ shops: undefined })),
  ]);
  return found.job ? { job: found.job, shops: details.shops ?? [] } : null;
}

const never = () => () => {};

export function RequestDesk() {
  const [text, setText] = useState("");
  const [pin, setPin] = useState("");
  const [request, setRequest] = useState<RepairRequest | null>(null);
  const [message, setMessage] = useState<Message | null>(null);
  const [reading, setReading] = useState(false);
  const [place, setPlace] = useState<Place | null>(null);
  const [search, setSearch] = useState<Search>({ status: "idle" });
  const [job, setJob] = useState<Job | null>(null);
  const [speaking, setSpeaking] = useState(false);
  const [restoring, setRestoring] = useState(false);
  // False until the page's code is running. Submitting before that would reload the page.
  const loaded = useSyncExternalStore(never, () => true, () => false);
  const busy = restoring || speaking || reading;
  const step: Step = job ? (isDone(job) ? "Answer" : "Calls") : request || restoring ? "Pick" : "Ask";
  // The answer appears above the calls, so arriving there shouldn't move the page under someone reading.
  const screen = step === "Answer" ? "Calls" : step;
  const box = useRef<HTMLTextAreaElement>(null);
  const pinBox = useRef<HTMLInputElement>(null);
  const main = useRef<HTMLElement>(null);
  const seen = useRef(screen);
  const shownJob = useRef<string | null>(null);

  function startOver() {
    setRequest(null);
    setSearch({ status: "idle" });
    setJob(null);
    setMessage(null);
    shownJob.current = null;
    rememberJob(null);
  }

  // Runs on every visit. Next.js keeps this page's state while someone reads the other page.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const id = params.get("job");
    const say = params.get("say");
    async function arrive() {
      if (id === shownJob.current && !say) {
        // Anything typed while the page was still loading.
        if (box.current?.value) setText(box.current.value);
        if (pinBox.current?.value) setPin(pinBox.current.value);
        return;
      }
      startOver();
      if (!id) {
        if (say) {
          setText(say.slice(0, MAX_LENGTH));
          setPin(params.get("pin")?.slice(0, PIN_LENGTH) ?? "");
        }
        return;
      }
      rememberJob(id);
      setRestoring(true);
      try {
        const found = await restoreJob(id);
        if (found) {
          shownJob.current = id;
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
    void arrive();
  }, []);

  // Each step replaces the one before it, so start at its top and tell screen readers where they are.
  useEffect(() => {
    if (seen.current === screen) return;
    seen.current = screen;
    window.scrollTo({ top: 0, behavior: "instant" });
    if (screen === "Ask") box.current?.focus({ preventScroll: true });
    else main.current?.querySelector("h1")?.focus({ preventScroll: true });
  }, [screen]);

  async function submit() {
    if (busy) return;
    if (!text.trim()) {
      setMessage({ kind: "question", text: "What do you need repaired, and where?" });
      box.current?.focus();
      return;
    }
    // A PIN code in the sentence means the person is asking about that place, wherever they are.
    const pincode = findPincode(text) ?? (place ? null : readPincode(pin));
    if (!pincode && !place) {
      setMessage({
        kind: "question",
        text: pin.trim()
          ? "That PIN code isn't right. It has 6 digits, like 560038."
          : "Add your PIN code or use your location. Many cities have areas with the same name.",
      });
      pinBox.current?.focus();
      return;
    }
    startOver();
    if (pincode) setPin(pincode);
    setReading(true);
    let ready: RepairRequest | null = null;
    try {
      const data = await post<ParseResult>("/api/parse", {
        text,
        nearby: pincode ? `PIN ${pincode}` : place?.area,
      });
      if ("error" in data) {
        setMessage({ kind: "error", text: data.error });
      } else if (data.ok) {
        ready = pincode ? { ...data.request, pincode } : data.request;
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
    const here = ready.pincode ? undefined : place;
    // A different area named in the sentence wins over the person's own location.
    const where = here && (ready.area === here.area ? { from: here.point } : { near: here.point });
    try {
      const data = await post<{ shops: Shop[]; mode?: CallMode; message?: string }>("/api/search", {
        ...ready,
        ...where,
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

  function startAgain() {
    startOver();
    setText("");
  }

  /** Puts a ready-made sentence in the form, for the person to change or send. */
  function use(sentence: string, pincode: string) {
    setText(sentence);
    setPin(pincode);
    setPlace(null);
    setMessage(null);
    box.current?.focus();
  }

  return (
    <>
      <TopBar fresh link={{ href: "/how-it-works", label: "How it works" }}>
        <Trail step={step} />
      </TopBar>
      <main ref={main}>
        {step === "Ask" ? (
          <Board>
            <h1>
              What’s broken? <span>Jawab rings the shops.</span>
            </h1>
            <p id="request-help" className="ask-help">
              Say it once, in your language. Jawab phones shops near you and brings back their answers.
            </p>
            <form
              onSubmit={(event) => {
                event.preventDefault();
                void submit();
              }}
            >
              <label htmlFor="request" className="sr-only">
                What needs fixing, and where?
              </label>
              <textarea
                id="request"
                ref={box}
                rows={2}
                dir="auto"
                maxLength={MAX_LENGTH}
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
              <div className="form-tools">
                <MicButton
                  disabled={busy && !speaking}
                  onActive={setSpeaking}
                  onText={(spoken) => {
                    setText(spoken);
                    setPin(findPincode(spoken) ?? pin);
                    setMessage({ kind: "question", text: "Check what I heard, then find shops." });
                    box.current?.focus();
                  }}
                />
                {!place && (
                  <>
                    <label className="pin">
                      PIN code
                      <input
                        ref={pinBox}
                        inputMode="numeric"
                        autoComplete="postal-code"
                        maxLength={PIN_LENGTH}
                        value={pin}
                        readOnly={busy}
                        aria-required="true"
                        aria-describedby="request-message"
                        onChange={(event) => setPin(event.target.value)}
                      />
                    </label>
                    <span className="or">or</span>
                  </>
                )}
                <LocationButton place={place} onChange={setPlace} disabled={busy} />
              </div>
              <p id="request-message" role="status" className={message ? `message ${message.kind}` : ""}>
                {message?.text}
              </p>
              <button type={loaded ? "submit" : "button"} className="go" disabled={busy}>
                {reading ? "Reading…" : "Find shops"}
              </button>
              <Starters busy={busy} onStarter={use} />
            </form>
          </Board>
        ) : (
          <div className="round">
            {job ? (
              <CallBoard job={job} shops={search.status === "done" ? search.shops : []} onUpdate={setJob} onNew={startAgain} />
            ) : request ? (
              <>
                <RequestSquares request={request} busy={search.status === "searching"} onChange={startOver} />
                {search.status === "done" && search.shops.length ? (
                  <ShopPicker
                    shops={search.shops}
                    request={request}
                    mode={search.mode}
                    onStarted={(started) => {
                      shownJob.current = started.id;
                      setJob(started);
                      rememberJob(started.id);
                    }}
                  />
                ) : (
                  <>
                    <p role="status" className="results-note">
                      {search.status === "done" ? search.message : `Looking for shops near ${request.area}…`}
                    </p>
                    {search.status === "done" && (
                      <p>
                        You can still <Link className="link" href="/how-it-works">watch a sample round</Link>.
                      </p>
                    )}
                  </>
                )}
              </>
            ) : (
              <h1 tabIndex={-1} className="results-note">
                Loading your request…
              </h1>
            )}
          </div>
        )}
      </main>
    </>
  );
}
