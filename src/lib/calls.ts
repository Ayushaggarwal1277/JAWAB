import { placeCall } from "./caller";
import { createDispatcher } from "./dispatch";
import { matchesSecret } from "./secret";
import { store } from "./store";
import type { CallMode } from "./types";

/** Real calls are off on a developer's machine and on when deployed, unless set otherwise. */
function callsAreOn(): boolean {
  const mode = process.env.CALL_MODE;
  if (mode === "simulate") return false;
  return mode === "demo" || mode === "live" || process.env.NODE_ENV === "production";
}

const passcodeFor = (mode: CallMode) =>
  mode === "live" ? process.env.LIVE_PASSCODE : mode === "demo" ? process.env.DEMO_PASSCODE : undefined;

/** Who a visitor can ask Jawab to ring. A kind of call with no passcode set stays off. */
export const callChoices = (): CallMode[] => [
  "simulate",
  ...(["demo", "live"] as const).filter((mode) => callsAreOn() && passcodeFor(mode)),
];

export const mayCall = (mode: CallMode, passcode: string) =>
  mode === "simulate" || (callChoices().includes(mode) && matchesSecret(passcode, passcodeFor(mode)));

export const dispatcher = () =>
  createDispatcher(store(), placeCall, { dailyCap: Number(process.env.DAILY_CALL_CAP || 40) });
