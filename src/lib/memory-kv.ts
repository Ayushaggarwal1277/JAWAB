import type { Kv } from "./kv";

type Value = Map<string, string> | string[] | number;

/** In-memory stand-in for Redis, for tests and local development. Expiry is recorded, not applied. */
export class MemoryKv implements Kv {
  private data = new Map<string, Value>();
  private expiries = new Set<string>();

  private open<T extends Value>(key: string, empty: T): T {
    if (!this.data.has(key)) this.data.set(key, empty);
    return this.data.get(key) as T;
  }

  async hset(key: string, fields: Record<string, string>) {
    const hash = this.open(key, new Map<string, string>());
    for (const [field, value] of Object.entries(fields)) hash.set(field, value);
  }
  async hgetall(key: string) {
    return Object.fromEntries((this.data.get(key) as Map<string, string>) ?? []);
  }
  async rpush(key: string, values: string[]) {
    if (values.length) this.open<string[]>(key, []).push(...values);
  }
  async lrange(key: string) {
    return [...((this.data.get(key) as string[]) ?? [])];
  }
  async lpop(key: string) {
    return (this.data.get(key) as string[] | undefined)?.shift() ?? null;
  }
  async incr(key: string) {
    const next = this.open<number>(key, 0) + 1;
    this.data.set(key, next);
    return next;
  }
  async setIfNew(key: string) {
    if (this.data.has(key)) return false;
    this.data.set(key, 1);
    this.expiries.add(key);
    return true;
  }
  async expire(key: string) {
    this.expiries.add(key);
  }
  async del(key: string) {
    this.data.delete(key);
    this.expiries.delete(key);
  }
  keysWithoutExpiry() {
    return [...this.data.keys()].filter((key) => !this.expiries.has(key));
  }
}
