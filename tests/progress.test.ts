import { describe, expect, it } from "vitest";
import { endJob, isDone } from "@/lib/progress";
import type { Job } from "@/lib/types";

const job = {
  id: "job", request: {}, mode: "demo", wanted: 3, queue: ["c"],
  calls: [{ placeId: "a", status: "answered" }, { placeId: "b", status: "calling" }, { placeId: "c", status: "queued" }],
} as unknown as Job;

describe("endJob", () => {
  it("leaves nothing to wait for and keeps what shops already said", () => {
    const ended = endJob(job, "Expired");
    expect(isDone(job)).toBe(false);
    expect(isDone(ended)).toBe(true);
    expect(ended.stopped).toBe("Expired");
    expect(ended.calls.map((call) => call.status)).toEqual(["answered", "failed", "queued"]);
  });
});
