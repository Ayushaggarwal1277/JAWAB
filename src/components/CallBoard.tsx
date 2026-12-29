"use client";

import { useCallback, useEffect, useState } from "react";
import { firstAsked, formatAnswer, formatPrice, isGiven, slipRows, STATUS } from "@/lib/format";
import { endJob, isDone, visibleCalls } from "@/lib/progress";
import type { CallMode, CallRecord, Job, Shop, ShopPick } from "@/lib/types";
import { within } from "@/lib/within";
import { Handset, Pawn } from "./Pieces";
import { Recommendation } from "./Recommendation";

const POLL_MS = 2_000;

export const MODE_NOTE: Record<CallMode, string> = {
  simulate: "Practice run: nobody is being called, and the answers are made up.",
  demo: "Test call: Jawab rings your phone, not the shop, so the answers are your own.",
  live: "Live: Jawab is calling these shops for real.",
};

type Props = { job: Job; shops: Shop[]; onUpdate: (job: Job) => void; onNew: () => void };

export function CallBoard({ job, shops, onUpdate, onNew }: Props) {
  const [problem, setProblem] = useState("");
  const done = isDone(job);

  useEffect(() => {
    if (done) return;
    let stopped = false;
    let timer: ReturnType<typeof setTimeout>;
    async function check() {
      try {
        const response = await fetch(`/api/jobs/${job.id}`, { signal: within(15) });
        const data: { job: Job } | { error: string } = await response.json();
        if (stopped) return;
        if ("error" in data && response.status === 404) return onUpdate(endJob(job, data.error));
        if ("job" in data) onUpdate(data.job);
        setProblem("error" in data ? data.error : "");
      } catch {
        if (stopped) return;
        setProblem("Connection lost. Trying again…");
      }
      timer = setTimeout(check, POLL_MS);
    }
    timer = setTimeout(check, POLL_MS);
    return () => {
      stopped = true;
      clearTimeout(timer);
    };
  }, [done, job, onUpdate]);

  const savePick = useCallback((pick: ShopPick) => onUpdate({ ...job, pick }), [job, onUpdate]);
  const answered = job.calls.filter((call) => call.status === "answered").length;
  const asked = slipRows(job.request).filter((row) => row.given);
  const byId = new Map(shops.map((shop) => [shop.placeId, shop]));

  return (
    <section className="request" aria-labelledby="calls-title">
      <div className="round-head">
        <h1 id="calls-title" tabIndex={-1}>
          {done ? "What the shops said" : job.mode === "demo" ? "Ringing your phone" : "Calling the shops"}
        </h1>
        {done && (
          <button type="button" className="plain" onClick={onNew}>
            New request
          </button>
        )}
      </div>
      <p className="asked-for">{asked.map((row) => row.value).join(", ")}</p>
      <p className="shops-count" role="status">
        {answered} of {job.wanted} answered{done ? ". Calling is finished." : ""}
      </p>
      <p className="mode-note">{MODE_NOTE[job.mode]}</p>
      {job.stopped && <p className="call-problem">{job.stopped}</p>}
      {problem && <p className="call-problem">{problem}</p>}
      {done && answered > 0 && <Recommendation job={job} shops={shops} onPick={savePick} />}
      <ul className="lanes">
        {visibleCalls(job).map((call, index) => (
          <CallRow
            key={call.placeId}
            call={call}
            shop={byId.get(call.placeId)}
            seat={index % 4}
            best={call.placeId === job.pick?.placeId}
          />
        ))}
      </ul>
      <p className="attribution">Shop details from Google Maps</p>
    </section>
  );
}

type RowProps = { call: CallRecord; shop?: Shop; seat: number; best: boolean };

/** One shop's lane: its colour, then a square for each answer, which its pawn walks across. */
function CallRow({ call, shop, seat, best }: RowProps) {
  const { answers, status } = call;
  const answered = status === "answered";
  const first = firstAsked(answers?.price_note);
  return (
    <li className={`call seat-${seat}`}>
      <div className="call-head">
        {status === "calling" ? <Handset /> : <Pawn hollow={!answered && status !== "queued"} crown={best} />}
        <div>
          <h2 className="shop-name">{shop?.name ?? "Shop"}</h2>
          {shop && (
            <p>
              {shop.rating === null ? "No ratings yet" : `Rated ${shop.rating.toFixed(1)}`}, {shop.distanceKm} km away
            </p>
          )}
          <p className={`call-status ${status}`}>{STATUS[status]}</p>
        </div>
      </div>
      {answered ? (
        <dl className="answers">
          <Answer label="Can come" value={formatAnswer(answers?.available)} given={isGiven(answers?.available)} />
          <Answer label="Earliest" value={formatAnswer(answers?.earliest_time)} given={isGiven(answers?.earliest_time)} />
          <Answer label="Visit charge" value={formatPrice(answers?.visit_charge)} given={isGiven(answers?.visit_charge)} />
          <Answer label="Repair price" value={formatPrice(answers?.price_estimate)} given={isGiven(answers?.price_estimate)} />
        </dl>
      ) : (
        <div className={`track ${status}`} aria-hidden="true">
          <i />
          <i />
          <i />
          <i />
          {status === "calling" && (
            <span className="track-walker">
              <Pawn />
            </span>
          )}
        </div>
      )}
      {(call.failure || answered || !!call.transcript?.length) && (
        <div className="call-more">
          {call.failure && <p>{call.failure}</p>}
          {answered && answers?.price_note && (
            <p>{first ? `The shop first asked for ${first}.` : `Shop's note: ${answers.price_note}`}</p>
          )}
          {answered && shop && (
            <a className="link" href={`tel:${shop.phone.replace(/[^+\d]/g, "")}`}>
              Call {shop.phone}
            </a>
          )}
          {!!call.transcript?.length && (
            <details>
              <summary>Read the call</summary>
              <ol className="transcript">
                {call.transcript.map((turn, index) => (
                  <li key={index}>
                    <strong>{turn.role === "agent" ? "Jawab" : "Shop"}:</strong> {turn.en_text}
                  </li>
                ))}
              </ol>
            </details>
          )}
        </div>
      )}
    </li>
  );
}

function Answer({ label, value, given }: { label: string; value: string; given: boolean }) {
  return (
    <div className={given ? "" : "blank"}>
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}
