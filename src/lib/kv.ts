import { Redis } from "@upstash/redis";
import { MemoryKv } from "./memory-kv";

/** The few Redis commands the app needs. Values are always plain strings. */
export interface Kv {
  hset(key: string, fields: Record<string, string>): Promise<void>;
  hgetall(key: string): Promise<Record<string, string>>;
  rpush(key: string, values: string[]): Promise<void>;
  lrange(key: string): Promise<string[]>;
  lpop(key: string): Promise<string | null>;
  incr(key: string): Promise<number>;
  /** Sets the key only if it doesn't exist. True if this call set it. */
  setIfNew(key: string, ttlSeconds: number): Promise<boolean>;
  expire(key: string, ttlSeconds: number): Promise<void>;
  del(key: string): Promise<void>;
}

export function upstashKv(url: string, token: string): Kv {
  // Automatic parsing would turn an ID such as "123" into a number.
  // With it off, HGETALL returns a flat [field, value, ...] array.
  const redis = new Redis({ url, token, automaticDeserialization: false });
  return {
    async hset(key, fields) {
      await redis.hset(key, fields);
    },
    async hgetall(key) {
      const flat = ((await redis.hgetall(key)) ?? []) as unknown as string[];
      const fields: Record<string, string> = {};
      for (let i = 0; i < flat.length; i += 2) fields[flat[i]] = flat[i + 1];
      return fields;
    },
    async rpush(key, values) {
      if (values.length) await redis.rpush(key, ...values);
    },
    lrange: (key) => redis.lrange<string>(key, 0, -1),
    lpop: (key) => redis.lpop<string>(key),
    incr: (key) => redis.incr(key),
    async setIfNew(key, ttlSeconds) {
      return (await redis.set(key, "1", { nx: true, ex: ttlSeconds })) === "OK";
    },
    async expire(key, ttlSeconds) {
      await redis.expire(key, ttlSeconds);
    },
    async del(key) {
      await redis.del(key);
    },
  };
}

const shared = globalThis as typeof globalThis & { jawabKv?: Kv };

/** Upstash when configured. In development only, falls back to this process's memory. */
export function defaultKv(): Kv {
  if (shared.jawabKv) return shared.jawabKv;
  const { UPSTASH_REDIS_REST_URL: url, UPSTASH_REDIS_REST_TOKEN: token } = process.env;
  if (url && token) return (shared.jawabKv = upstashKv(url, token));
  if (process.env.NODE_ENV === "production") {
    throw new Error("UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN must be set");
  }
  return (shared.jawabKv = new MemoryKv());
}
