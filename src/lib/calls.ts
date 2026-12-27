import { placeCall } from "./caller";
import { createDispatcher } from "./dispatch";
import { store } from "./store";
import type { CallMode } from "./types";

/** Simulated on a developer's machine and testers' phones when deployed, unless set otherwise. */
export function callMode(): CallMode {
  const mode = process.env.CALL_MODE;
  if (mode === "simulate" || mode === "demo" || mode === "live") return mode;
  return process.env.NODE_ENV === "production" ? "demo" : "simulate";
}

export const dispatcher = () =>
  createDispatcher(store(), placeCall, {
    demoPhones: (process.env.DEMO_PHONES ?? "").split(",").map((phone) => phone.trim()).filter(Boolean),
    dailyCap: Number(process.env.DAILY_CALL_CAP || 40),
  });
