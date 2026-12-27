import { Redis } from "@upstash/redis";

let cachedClient: Redis | null | undefined;

/**
 * Lazy, null-safe Upstash Redis client.
 * Returns null when UPSTASH_REDIS_REST_URL or UPSTASH_REDIS_REST_TOKEN are unset
 * so builds and local dev never crash without Redis credentials.
 */
export function getRedisClient(): Redis | null {
  if (cachedClient !== undefined) return cachedClient;
  const url = process.env.UPSTASH_REDIS_REST_URL?.trim();
  const token = process.env.UPSTASH_REDIS_REST_TOKEN?.trim();
  if (!url || !token) {
    cachedClient = null;
    return null;
  }
  cachedClient = new Redis({ url, token });
  return cachedClient;
}

export async function pingRedis(): Promise<"PONG" | null> {
  const client = getRedisClient();
  if (!client) return null;
  try {
    const res = await client.ping();
    return res === "PONG" ? "PONG" : null;
  } catch (err) {
    console.warn("[redis] ping failed:", err instanceof Error ? err.message : String(err));
    return null;
  }
}

export async function cacheGet<T>(key: string): Promise<T | null> {
  const client = getRedisClient();
  if (!client) return null;
  try {
    return (await client.get<T>(`cache:${key}`)) ?? null;
  } catch (err) {
    console.warn("[redis] cacheGet failed:", err instanceof Error ? err.message : String(err));
    return null;
  }
}

export async function cacheSet<T>(key: string, value: T, ttlSeconds = 60): Promise<boolean> {
  const client = getRedisClient();
  if (!client) return false;
  try {
    await client.set(`cache:${key}`, value, { ex: Math.max(1, Math.floor(ttlSeconds)) });
    return true;
  } catch (err) {
    console.warn("[redis] cacheSet failed:", err instanceof Error ? err.message : String(err));
    return false;
  }
}

/**
 * Fixed-window distributed rate limiter backed by Upstash Redis.
 * Uses a pipelined INCR + EXPIRE (NX when supported) with -1 TTL recovery.
 * Returns null when Redis is unavailable so callers can fall back cleanly.
 */
export async function redisRateLimit(
  key: string,
  limit: number,
  windowSeconds = 60,
): Promise<{ allowed: boolean; remaining: number; retryAfterSeconds: number } | null> {
  const client = getRedisClient();
  if (!client) return null;
  const maxLimit = Math.max(1, Math.floor(limit));
  const ttl = Math.max(1, Math.floor(windowSeconds));
  const bucketKey = `rl:${key}`;
  try {
    const count = await client.incr(bucketKey);
    if (count === 1) {
      await client.expire(bucketKey, ttl);
    }
    if (count > maxLimit) {
      const remainingTtl = await client.ttl(bucketKey);
      // Recover if a previous expire call failed so the bucket never locks permanently.
      if (remainingTtl === -1) {
        await client.expire(bucketKey, ttl);
      }
      return {
        allowed: false,
        remaining: 0,
        retryAfterSeconds: Math.max(1, remainingTtl > 0 ? remainingTtl : ttl),
      };
    }
    return { allowed: true, remaining: Math.max(0, maxLimit - count), retryAfterSeconds: 0 };
  } catch (err) {
    console.warn("[redis] rateLimit failed:", err instanceof Error ? err.message : String(err));
    return null;
  }
}
