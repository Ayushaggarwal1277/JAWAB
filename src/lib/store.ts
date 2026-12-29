import { defaultKv, type Kv } from "./kv";
import { MAX_ATTEMPTS } from "./progress";
import type { CallMode, CallRecord, Job, Point, RepairRequest, ShopPick } from "./types";

const WEEK = 7 * 24 * 60 * 60;

// Google lets coordinates be kept for 30 days at most.
const PIN_SECONDS = 29 * 24 * 60 * 60;

const pinKey = (pincode: string) => `pin:${pincode}`;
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

  async function countToday(what: string, now: Date): Promise<number> {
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
      await Promise.all(calls.map((call) => updateCall(id, call.placeId, call)));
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
        // Off the queue but not marked yet: its call is about to start, so the job isn't finished.
        if (call.status === "queued" && !queue.includes(placeId)) call.status = "calling";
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

    /** Where a PIN code is, if someone asked about it lately. Saves one of Google's daily requests. */
    async getPin(pincode: string): Promise<Point | null> {
      const { latitude, longitude } = await kv.hgetall(pinKey(pincode));
      return latitude && longitude ? { latitude: Number(latitude), longitude: Number(longitude) } : null;
    },
    async savePin(pincode: string, { latitude, longitude }: Point) {
      await kv.hset(pinKey(pincode), { latitude: String(latitude), longitude: String(longitude) });
      await kv.expire(pinKey(pincode), PIN_SECONDS);
    },

    stopJob: (jobId: string, reason: string) => kv.hset(jobKey(jobId), { stopped: reason }),
    savePick: (jobId: string, pick: ShopPick) => kv.hset(jobKey(jobId), { pick: JSON.stringify(pick) }),

    /**
     * Only one update at a time may decide who to call next. The lock lapses if a server dies, but
     * has to outlast 6 shops in a row that each take the full 15 seconds to fail.
     */
    lockJob: (jobId: string) => kv.setIfNew(`${jobKey(jobId)}:lock`, 100),
    unlockJob: (jobId: string) => kv.del(`${jobKey(jobId)}:lock`),

    /** True for the first caller only, so a repeated webhook can't start another call. */
    claimFinish: (jobId: string, placeId: string): Promise<boolean> =>
      kv.setIfNew(`${jobKey(jobId)}:finished:${placeId}`, WEEK),

    /** Lets a result be sent again after it couldn't be saved. */
    releaseFinish: (jobId: string, placeId: string) => kv.del(`${jobKey(jobId)}:finished:${placeId}`),

    /** The next shop to call, or null when the queue (6 shops at most) is used up. */
    takeNext: (jobId: string): Promise<string | null> => kv.lpop(queueKey(jobId)),

    /** Each counts one more for today, India time, and returns the total. */
    countCallToday: (now = new Date()) => countToday("calls", now),
    countSearchToday: (now = new Date()) => countToday("searches", now),
    countLocateToday: (now = new Date()) => countToday("locates", now),
    countTranscriptToday: (now = new Date()) => countToday("transcripts", now),
    countParseToday: (now = new Date()) => countToday("parses", now),
    /** The same for one visitor or phone, known only by a hash. */
    countVisitorToday: (visitor: string, what: string, now = new Date()) =>
      countToday(`visitor:${visitor}:${what}`, now),
    countSpeechToday: (now = new Date()) => countToday("speeches", now),
  };
}

export type Store = ReturnType<typeof createStore>;

export const store = () => createStore(defaultKv());
