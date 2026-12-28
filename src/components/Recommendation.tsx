"use client";

import { useEffect, useRef, useState } from "react";
import { canSpeak } from "@/lib/format";
import type { Job, Shop, ShopPick } from "@/lib/types";
import { within } from "@/lib/within";

type Props = { job: Job; shops: Shop[]; onPick: (pick: ShopPick) => void };

/** Suggests one shop once calling is finished. The full comparison stays below it. */
export function Recommendation({ job, shops, onPick }: Props) {
  const { id, pick } = job;
  const [status, setStatus] = useState<"asking" | "none" | "failed">("asking");

  useEffect(() => {
    if (pick) return;
    let stopped = false;
    async function ask() {
      try {
        const response = await fetch(`/api/jobs/${id}/pick`, { method: "POST", signal: within(40) });
        const data: { pick: ShopPick | null } | { error: string } = await response.json();
        if (stopped) return;
        if ("error" in data) setStatus("failed");
        else if (data.pick) onPick(data.pick);
        else setStatus("none");
      } catch {
        if (!stopped) setStatus("failed");
      }
    }
    void ask();
    return () => {
      stopped = true;
    };
  }, [id, pick, onPick]);

  if (!pick) {
    return (
      <p role="status" className="pick-note">
        {status === "asking"
          ? "Comparing their answers…"
          : status === "none"
            ? "None of these shops can come."
            : "I couldn't pick one for you. Compare their answers below."}
      </p>
    );
  }
  const shop = shops.find((item) => item.placeId === pick.placeId);
  return (
    <section className="pick" aria-labelledby="pick-title">
      <h3 id="pick-title">
        {pick.fits ? "Best fit" : "Closest fit"}: {shop?.name ?? "this shop"}
      </h3>
      <p lang={pick.language} dir="auto">{pick.reason}</p>
      {pick.fits && <p className="pick-how">Picked by how well the answers match your request, not by rating.</p>}
      {canSpeak(pick.language) && <Listen src={`/api/jobs/${id}/speech`} />}
    </section>
  );
}

function Listen({ src }: { src: string }) {
  const audio = useRef<HTMLAudioElement>(null);
  const [state, setState] = useState<"idle" | "loading" | "playing" | "failed">("idle");

  async function toggle() {
    const player = audio.current;
    if (!player) return;
    if (state === "playing") {
      player.pause();
      player.currentTime = 0;
      return;
    }
    setState("loading");
    try {
      if (player.error) player.load();
      await player.play();
    } catch {
      setState("failed");
    }
  }

  return (
    <>
      <audio
        ref={audio}
        src={src}
        preload="none"
        onPlaying={() => setState("playing")}
        onPause={() => setState("idle")}
        onEnded={() => setState("idle")}
      />
      <button type="button" className="listen" disabled={state === "loading"} onClick={toggle}>
        {state === "loading" ? "Getting the voice…" : state === "playing" ? "Stop" : "Listen"}
      </button>
      <span role="status">{state === "failed" ? " Couldn't play it. Try again." : ""}</span>
    </>
  );
}
