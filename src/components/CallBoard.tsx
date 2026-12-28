"use client";

import { useCallback, useEffect, useState } from "react";
import { formatAnswer, formatPrice } from "@/lib/format";
import { endJob, isDone, visibleCalls } from "@/lib/progress";
import type { CallMode, CallRecord, Job, Shop, ShopPick } from "@/lib/types";
import { Recommendation } from "./Recommendation";

const POLL_MS = 2_000;

const STATUS: Record<CallRecord["status"], string> = {
  queued: "Waiting",
  calling: "Calling now…",
  answered: "Answered",
  no_info: "No clear answer",
  no_answer: "No answer",
  busy: "Line busy",
  failed: "Couldn't call",
};

export const MODE_NOTE: Record<CallMode, string> = {
  simulate: "Practice run: nobody is being called, and the answers are made up.",
  demo: "Demo: calls go to volunteer testers, not to these shops, so the answers are only examples.",
  live: "Live: Jawab is calling these shops for real.",
};

const bringIntoView = (section: HTMLElement | null) => section?.scrollIntoView({ block: "start" });

type Props = { job: Job; shops: Shop[]; onUpdate: (job: Job) => void };

export function CallBoard({ job, shops, onUpdate }: Props) {
  const [problem, setProblem] = useState("");
  const done = isDone(job);

  useEffect(() => {
    if (done) return;
    let stopped = false;
    let timer: ReturnType<typeof setTimeout>;
    async function check() {
      try {
        const response = await fetch(`/api/jobs/${job.id}`);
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
  const byId = new Map(shops.map((shop) => [shop.placeId, shop]));

  return (
    <section ref={bringIntoView} className="shops" aria-labelledby="calls-title">
      <h2 id="calls-title">{done ? "What the shops said" : "Calling the shops"}</h2>
      <p className="shops-count" role="status">
        {answered} of {job.wanted} answered{done ? ". Calling is finished." : ""}
      </p>
      <p className="mode-note">{MODE_NOTE[job.mode]}</p>
      {job.stopped && <p className="call-problem">{job.stopped}</p>}
      {problem && <p className="call-problem">{problem}</p>}
      {done && answered > 0 && <Recommendation job={job} shops={shops} onPick={savePick} />}
      <ul className="shop-list">
        {visibleCalls(job).map((call) => (
          <CallRow key={call.placeId} call={call} shop={byId.get(call.placeId)} />
        ))}
      </ul>
      <p className="attribution">Shop details from Google Maps</p>
    </section>
  );
}

function CallRow({ call, shop }: { call: CallRecord; shop?: Shop }) {
  const { answers } = call;
  return (
    <li className="call">
      <div className="call-head">
        <h3 className="shop-name">{shop?.name ?? "Shop"}</h3>
        <p className={`call-status ${call.status}`}>{STATUS[call.status]}</p>
      </div>
      {shop && (
        <p className="shop-address">
          {shop.rating === null ? "No ratings yet" : `Rated ${shop.rating.toFixed(1)}`}, {shop.distanceKm} km away
        </p>
      )}
      {call.failure && <p>{call.failure}</p>}
      {call.status === "answered" && (
        <>
          <dl className="answers">
            <Answer label="Can come" value={formatAnswer(answers?.available)} />
            <Answer label="Earliest" value={formatAnswer(answers?.earliest_time)} />
            <Answer label="Visit charge" value={formatPrice(answers?.visit_charge)} />
            <Answer label="Repair price" value={formatPrice(answers?.price_estimate)} />
          </dl>
          {answers?.price_note && <p className="call-note">Shop&apos;s note: {answers.price_note}</p>}
          <div className="call-actions">
            {shop && (
              <a className="link" href={`tel:${shop.phone.replace(/[^+\d]/g, "")}`}>
                Call {shop.phone}
              </a>
            )}
          </div>
        </>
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
    </li>
  );
}

function Answer({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}
