"use client";

import { useEffect, useRef, useState } from "react";
import { within } from "@/lib/within";

const MAX_SECONDS = 28;
const TYPES = ["audio/webm;codecs=opus", "audio/mp4", "audio/webm"];

type State = "idle" | "starting" | "recording" | "reading";
type Props = { onText: (text: string) => void; onActive: (active: boolean) => void; disabled: boolean };

/** Records a spoken request and hands back its text, which the person can still edit. */
export function MicButton({ onText, onActive, disabled }: Props) {
  const [state, setState] = useState<State>("idle");
  const [problem, setProblem] = useState("");
  const recorder = useRef<MediaRecorder | null>(null);
  const gone = useRef(false);

  useEffect(() => {
    gone.current = false;
    return () => {
      gone.current = true;
      if (recorder.current?.state === "recording") recorder.current.stop();
    };
  }, []);

  function change(next: State, message = "") {
    if (gone.current) return;
    setState(next);
    setProblem(message);
    onActive(next !== "idle");
  }

  async function send(audio: Blob) {
    change("reading");
    try {
      const response = await fetch("/api/transcribe", {
        method: "POST",
        headers: { "Content-Type": audio.type },
        body: audio,
        signal: within(60),
      });
      const data: { text: string } | { error: string } = await response.json();
      if ("error" in data) return change("idle", data.error);
      if (!gone.current) onText(data.text);
      change("idle");
    } catch {
      change("idle", "Couldn't reach Jawab. Check your connection and try again.");
    }
  }

  async function record() {
    if (!navigator.mediaDevices || typeof MediaRecorder === "undefined") {
      setProblem("This browser can't record sound. Type your request instead.");
      return;
    }
    change("starting");
    let stream: MediaStream | undefined;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const release = () => stream?.getTracks().forEach((track) => track.stop());
      if (gone.current) return release();
      const mimeType = TYPES.find((type) => MediaRecorder.isTypeSupported(type));
      const current = new MediaRecorder(stream, { mimeType, audioBitsPerSecond: 32_000 });
      const parts: Blob[] = [];
      const limit = setTimeout(() => current.state === "recording" && current.stop(), MAX_SECONDS * 1000);
      current.ondataavailable = (event) => parts.push(event.data);
      current.onstop = () => {
        clearTimeout(limit);
        release();
        if (!gone.current) void send(new Blob(parts, { type: current.mimeType }));
      };
      recorder.current = current;
      current.start();
      change("recording");
    } catch (error) {
      stream?.getTracks().forEach((track) => track.stop());
      const blocked = error instanceof DOMException && error.name === "NotAllowedError";
      change(
        "idle",
        blocked
          ? "The microphone is blocked. Allow it in your browser settings, or type your request."
          : "I couldn't use the microphone. Type your request instead.",
      );
    }
  }

  return (
    <div className="mic">
      <button
        type="button"
        className={state === "recording" ? "mic-button on" : "mic-button"}
        disabled={disabled || state === "starting" || state === "reading"}
        onClick={() => (state === "recording" ? recorder.current?.stop() : void record())}
      >
        <span className="mic-spot">
          <Mic />
        </span>
        {state === "recording" ? "Stop and use this" : state === "reading" ? "Writing it down…" : "Speak instead"}
      </button>
      <p role="status" className={problem ? "where-problem" : state === "recording" ? "" : "sr-only"}>
        {problem || (state === "recording" ? "Listening… up to 28 seconds." : "")}
      </p>
    </div>
  );
}

function Mic() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
      <rect x="9" y="3" width="6" height="11" rx="3" />
      <path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3" />
    </svg>
  );
}
