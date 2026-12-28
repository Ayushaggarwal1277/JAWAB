import type { CallRecord, Job } from "./types";

export const MAX_ATTEMPTS = 6;

const count = (job: Job, status: CallRecord["status"]) =>
  job.calls.filter((call) => call.status === status).length;

/** How many more shops should be rung now to end up with the number of answers wanted. */
export const stillNeeded = (job: Job) =>
  job.stopped
    ? 0
    : Math.min(job.wanted - count(job, "answered") - count(job, "calling"), job.queue.length);

export const isDone = (job: Job) => count(job, "calling") === 0 && stillNeeded(job) <= 0;

/** Calls worth showing: everything tried, plus the shops next in line. Unused backups are left out. */
export function visibleCalls(job: Job): CallRecord[] {
  const next = new Set(job.queue.slice(0, Math.max(0, stillNeeded(job))));
  return job.calls.filter((call) => call.status !== "queued" || next.has(call.placeId));
}

/** Closes a job the server no longer knows, so the page isn't left waiting for it. */
export const endJob = (job: Job, reason: string): Job => ({
  ...job,
  stopped: reason,
  calls: job.calls.map((call) =>
    call.status === "calling" ? { ...call, status: "failed", failure: "Jawab lost track of this call" } : call,
  ),
});
