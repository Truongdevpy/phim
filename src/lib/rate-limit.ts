interface Bucket {
  tokens: number;
  lastRefill: number;
}

const memoryBuckets = new Map<string, Bucket>();

export function getClientIp(request: Request): string {
  const fwd = request.headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0].trim();
  return request.headers.get("x-real-ip")?.trim() || "unknown";
}

/**
 * Rate limiter with optional Upstash Redis REST support and in-memory token bucket fallback.
 */
export async function checkRateLimit(
  key: string,
  limit: number,
  windowSec: number
): Promise<{ allowed: boolean; remaining: number }> {
  const upstashUrl = process.env.UPSTASH_REDIS_REST_URL?.trim();
  const upstashToken = process.env.UPSTASH_REDIS_REST_TOKEN?.trim();

  if (upstashUrl && upstashToken) {
    try {
      const redisKey = `rl:${key}`;
      const res = await fetch(`${upstashUrl}/incr/${encodeURIComponent(redisKey)}`, {
        method: "POST",
        headers: { Authorization: `Bearer ${upstashToken}` },
        signal: AbortSignal.timeout(1500),
      });
      if (res.ok) {
        const data = (await res.json()) as { result?: number };
        const count = Number(data.result ?? 1);
        if (count === 1) {
          void fetch(
            `${upstashUrl}/expire/${encodeURIComponent(redisKey)}/${windowSec}`,
            {
              method: "POST",
              headers: { Authorization: `Bearer ${upstashToken}` },
            }
          ).catch(() => {});
        }
        return {
          allowed: count <= limit,
          remaining: Math.max(0, limit - count),
        };
      }
    } catch {
      // Fallback to in-memory token bucket
    }
  }

  const now = Date.now();
  const refillPerMs = limit / (windowSec * 1000);
  const existing = memoryBuckets.get(key) ?? {
    tokens: limit,
    lastRefill: now,
  };

  const elapsed = Math.max(0, now - existing.lastRefill);
  const tokens = Math.min(limit, existing.tokens + elapsed * refillPerMs);

  if (tokens < 1) {
    memoryBuckets.set(key, { tokens, lastRefill: now });
    return { allowed: false, remaining: 0 };
  }

  const nextTokens = tokens - 1;
  memoryBuckets.set(key, { tokens: nextTokens, lastRefill: now });

  if (memoryBuckets.size > 5000) {
    const firstKey = memoryBuckets.keys().next().value;
    if (firstKey) memoryBuckets.delete(firstKey);
  }

  return { allowed: true, remaining: Math.floor(nextTokens) };
}
