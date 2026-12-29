import { stillNeeded } from "./progress";
import { simulatedResult } from "./simulate";
import type { Store } from "./store";
import type { CallRecord, Job } from "./types";

const MAX_LINES = 4;
const CALL_TIMEOUT_MS = 10 * 60_000;
const OPEN_HOUR = 9;
const CLOSE_HOUR = 19;

/** `ownPhone` is the visitor's, in demo mode only. Live calls look up the shop's number. */
export type PlaceCall = (
  job: Job,
  placeId: string,
  ownPhone?: string,
) => Promise<{ attemptId: string }>;

export type Settings = { dailyCap: number };
export type CallResult = Pick<CallRecord, "status" | "answers" | "transcript" | "failure">;

const hourInIndia = (time: number) =>
  Number(
    new Intl.DateTimeFormat("en-GB", {
      timeZone: "Asia/Kolkata",
      hour: "2-digit",
      hourCycle: "h23",
    }).format(time),
  );

const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export function createDispatcher(
  store: Store,
  placeCall: PlaceCall,
  settings: Settings,
  now: () => number = Date.now,
) {
  /**
   * Saves how a call ended, once. An overdue call is always ended, in case a server claimed its
   * result and died before saving it.
   */
  async function settle(jobId: string, call: CallRecord, result: CallResult, overdue = false) {
    if (!(await store.claimFinish(jobId, call.placeId)) && !overdue) return;
    try {
      await store.updateCall(jobId, call.placeId, result);
    } catch (error) {
      await store.releaseFinish(jobId, call.placeId);
      throw error;
    }
  }

  /**
   * Ends simulated calls that have run their course, and real ones whose result never came. Only
   * the holder of the job's lock starts calls, so one without a start time was abandoned.
   */
  async function settleOverdue(job: Job): Promise<boolean> {
    const ended = job.calls.flatMap((call, index) => {
      if (call.status !== "calling") return [];
      if (call.startedAt === undefined) {
        return [{ call, result: { status: "failed", failure: "The call couldn't be placed" } as CallResult }];
      }
      const elapsed = now() - call.startedAt;
      if (job.mode === "simulate") {
        const result = simulatedResult(index, elapsed);
        return result ? [{ call, result }] : [];
      }
      return elapsed > CALL_TIMEOUT_MS
        ? [{ call, result: { status: "failed", failure: "No result came back" } as CallResult }]
        : [];
    });
    await Promise.all(ended.map(({ call, result }) => settle(job.id, call, result, true)));
    return ended.length > 0;
  }

  /** Reserves everything one call needs. Null means no more calls can start right now. */
  async function startNext(job: Job, ownPhone?: string): Promise<CallRecord | null> {
    if (job.mode === "live") {
      const hour = hourInIndia(now());
      if (hour < OPEN_HOUR || hour >= CLOSE_HOUR) {
        await store.stopJob(job.id, "Shops are only called between 9 am and 7 pm.");
        return null;
      }
    }
    if (job.mode === "demo" && !ownPhone) {
      // The number is never saved, so a call that didn't start straight away can't start later.
      await store.stopJob(job.id, "Jawab couldn't ring your phone. Please start again.");
      return null;
    }
    if (job.mode !== "simulate" && (await store.countCallToday(new Date(now()))) > settings.dailyCap) {
      await store.stopJob(job.id, "Jawab has used up today's calls. Please try again tomorrow.");
      return null;
    }
    const placeId = await store.takeNext(job.id);
    if (!placeId) return null;
    const call: CallRecord = { placeId, status: "calling", startedAt: now() };
    await store.updateCall(job.id, placeId, call);
    return call;
  }

  /** Places one call. False if it couldn't be placed, so another shop should be tried. */
  async function ring(job: Job, call: CallRecord, ownPhone?: string): Promise<boolean> {
    if (job.mode === "simulate") return true;
    try {
      const { attemptId } = await placeCall(job, call.placeId, job.mode === "demo" ? ownPhone : undefined);
      // The phone is ringing by now, so failing to save the ID mustn't count as a failed call.
      await store
        .updateCall(job.id, call.placeId, { attemptId })
        .catch((error) => console.error("attempt ID not saved", error));
      return true;
    } catch (error) {
      console.error("call not placed", error);
      await settle(job.id, call, { status: "failed", failure: "The call couldn't be placed" });
      return false;
    }
  }

  async function step(jobId: string, ownPhone?: string) {
    // Each pass either finishes or uses up a shop, so the queue bounds this loop.
    for (;;) {
      let job = await store.getJob(jobId);
      if (!job) return;
      if (await settleOverdue(job)) job = (await store.getJob(jobId)) ?? job;
      const ringing = job.calls.filter((call) => call.status === "calling").length;
      const room = Math.min(MAX_LINES - ringing, stillNeeded(job));
      const started: CallRecord[] = [];
      while (started.length < room) {
        const call = await startNext(job, ownPhone);
        if (!call) break;
        started.push(call);
      }
      const current = job;
      const placed = await Promise.all(started.map((call) => ring(current, call, ownPhone)));
      if (placed.every(Boolean)) return;
    }
  }

  /**
   * Brings a job up to date. Safe to call at any time, from several places at once. A demo call
   * needs `ownPhone`, which only the request that starts it has.
   */
  async function advance(jobId: string, ownPhone?: string) {
    for (let attempt = 0; attempt < 40; attempt++) {
      if (await store.lockJob(jobId)) {
        try {
          await step(jobId, ownPhone);
        } finally {
          await store.unlockJob(jobId);
        }
        return;
      }
      await pause(100);
    }
  }

  async function finish(jobId: string, placeId: string, result: CallResult) {
    const call = (await store.getJob(jobId))?.calls.find((item) => item.placeId === placeId);
    if (!call) return;
    await settle(jobId, call, result);
    await advance(jobId);
  }

  return { advance, finish };
}
