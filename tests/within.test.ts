import { afterEach, describe, expect, it, vi } from "vitest";
import { within } from "@/lib/within";

afterEach(() => vi.unstubAllGlobals());

describe("within", () => {
  it("gives up once the time has passed, and not before", async () => {
    const signal = within(0.05);
    expect(signal?.aborted).toBe(false);
    await new Promise((resolve) => setTimeout(resolve, 120));
    expect(signal?.aborted).toBe(true);
  });

  it("just waits in an old browser that can't give up", () => {
    vi.stubGlobal("AbortSignal", class {});
    expect(within(1)).toBeUndefined();
  });
});
