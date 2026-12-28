import { defaultKv, type Kv } from "./kv";
import { MAX_ATTEMPTS } from "./progress";
import type { CallMode, CallRecord, Job, RepairRequest, ShopPick } from "./types";

const WEEK = 7 * 24 * 60 * 60;
// Longer than any call lasts, so a line is never stuck for good.
const LINE_SECONDS = 11 * 60;

const jobKey = (id: string) => `job:${id}`;
const callsKey = (id: string) => `job:${id}:calls`;
const queueKey = (id: string) => `job:${id}:queue`;

/** The calendar date in India, such as "2026-12-27". */
const indiaDate = (now: Date) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(now);

export function createStore(kv: Kv) {
  /**
   * Each detail of each call is its own hash field ("placeId|status"), so updates that
   * arrive together, even for the same shop, can't overwrite one another.
   */
  async function updateCall(jobId: string, placeId: string, patch: Partial<CallRecord>) {
    const fields: Record<string, string> = {};
    for (const [name, value] of Object.entries(patch)) {
      if (name !== "placeId" && value !== undefined) {
        fields[`${placeId}|${name}`] = JSON.stringify(value);
      }
    }
    if (Object.keys(fields).length) await kv.hset(callsKey(jobId), fields);
  }

  async function countToday(what: "calls" | "searches" | "locates" | "transcripts" | "speeches", now: Date): Promise<number> {
    const key = `${what}:${indiaDate(now)}`;
    const total = await kv.incr(key);
    await kv.expire(key, 2 * 24 * 60 * 60);
    return total;
  }

  return {
    updateCall,

    /** The first `wanted` shops are the ones to call; the rest are backups. */
    async createJob(
      request: RepairRequest,
      placeIds: string[],
      mode: CallMode,
      wanted = placeIds.length,
    ): Promise<Job> {
      const id = crypto.randomUUID();
      const queue = [...new Set(placeIds)].slice(0, MAX_ATTEMPTS);
      const calls = queue.map((placeId): CallRecord => ({ placeId, status: "queued" }));
      for (const call of calls) await updateCall(id, call.placeId, call);
      await kv.rpush(queueKey(id), queue);
      await kv.hset(jobKey(id), {
        request: JSON.stringify(request),
        mode,
        placeIds: JSON.stringify(queue),
        wanted: String(wanted),
      });
      await Promise.all([jobKey(id), callsKey(id), queueKey(id)].map((key) => kv.expire(key, WEEK)));
      return { id, request, mode, calls, queue, wanted };
    },

    async getJob(id: string): Promise<Job | null> {
      const [job, details, queue] = await Promise.all([
        kv.hgetall(jobKey(id)),
        kv.hgetall(callsKey(id)),
        kv.lrange(queueKey(id)),
      ]);
      if (!job.request) return null;
      const calls = (JSON.parse(job.placeIds) as string[]).map((placeId) => {
        const call: Record<string, unknown> = { placeId };
        for (const [field, value] of Object.entries(details)) {
          const split = field.lastIndexOf("|");
          if (field.slice(0, split) === placeId) call[field.slice(split + 1)] = JSON.parse(value);
        }
        return call as CallRecord;
      });
      return {
        id,
        request: JSON.parse(job.request),
        mode: job.mode as CallMode,
        calls,
        queue,
        wanted: Number(job.wanted),
        ...(job.stopped && { stopped: job.stopped }),
        ...(job.pick && { pick: JSON.parse(job.pick) as ShopPick }),
      };
    },

    stopJob: (jobId: string, reason: string) => kv.hset(jobKey(jobId), { stopped: reason }),
    savePick: (jobId: string, pick: ShopPick) => kv.hset(jobKey(jobId), { pick: JSON.stringify(pick) }),

    /** Only one update at a time may decide who to call next. The lock lapses if a server dies. */
    lockJob: (jobId: string) => kv.setIfNew(`${jobKey(jobId)}:lock`, 30),
    unlockJob: (jobId: string) => kv.del(`${jobKey(jobId)}:lock`),

    /** Reserves a free tester phone, by position, so nobody is rung twice at once. */
    async takeLine(lines: number): Promise<number | null> {
      for (let line = 0; line < lines; line++) {
        if (await kv.setIfNew(`line:${line}`, LINE_SECONDS)) return line;
      }
      return null;
    },
    freeLine: (line: number) => kv.del(`line:${line}`),

    /** True for the first caller only, so a repeated webhook can't start another call. */
    claimFinish: (jobId: string, placeId: string): Promise<boolean> =>
      kv.setIfNew(`${jobKey(jobId)}:finished:${placeId}`, WEEK),

    /** The next shop to call, or null when the queue (6 shops at most) is used up. */
    takeNext: (jobId: string): Promise<string | null> => kv.lpop(queueKey(jobId)),

    /** Each counts one more for today, India time, and returns the total. */
    countCallToday: (now = new Date()) => countToday("calls", now),
    countSearchToday: (now = new Date()) => countToday("searches", now),
    countLocateToday: (now = new Date()) => countToday("locates", now),
    countTranscriptToday: (now = new Date()) => countToday("transcripts", now),
    countSpeechToday: (now = new Date()) => countToday("speeches", now),
  };
}

export type Store = ReturnType<typeof createStore>;

export const store = () => createStore(defaultKv());
