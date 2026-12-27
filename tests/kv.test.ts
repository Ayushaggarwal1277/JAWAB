import { afterEach, describe, expect, it, vi } from "vitest";
import { upstashKv } from "@/lib/kv";

afterEach(() => vi.unstubAllGlobals());

function reply(result: unknown) {
  // The client batches some commands, and then expects a list of replies.
  const fetch = vi.fn(async (url: string | URL) =>
    Response.json(String(url).endsWith("/pipeline") ? [{ result }] : { result }),
  );
  vi.stubGlobal("fetch", fetch);
  return upstashKv("https://example.upstash.io", "token");
}

describe("upstashKv", () => {
  it("turns Redis's flat reply into fields, leaving numeric strings alone", async () => {
    expect(await reply(["a|attemptId", '"123"', "b", "456"]).hgetall("k")).toEqual({
      "a|attemptId": '"123"',
      b: "456",
    });
  });

  it("reads a missing hash as empty", async () => {
    expect(await reply([]).hgetall("k")).toEqual({});
  });

  it("reports whether a key was newly set", async () => {
    expect(await reply("OK").setIfNew("k", 60)).toBe(true);
    expect(await reply(null).setIfNew("k", 60)).toBe(false);
  });
});
