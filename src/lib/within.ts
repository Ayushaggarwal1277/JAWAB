/**
 * Gives up on a request that never gets a reply, as happens on a patchy connection. Without this
 * the page would sit waiting. Old browsers that can't do it just wait.
 */
export const within = (seconds: number): AbortSignal | undefined =>
  "timeout" in AbortSignal ? AbortSignal.timeout(seconds * 1000) : undefined;
