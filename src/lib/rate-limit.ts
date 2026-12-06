interface Bucket {
  timestamps: number[];
}

declare global {
  var __tanglawRateLimitStore: Map<string, Bucket> | undefined;
}

const WINDOW_MS = 10 * 60 * 1000; // 10 minutes
const MAX_REQUESTS_PER_WINDOW = 60; // generous for shared event Wi-Fi / booth tablets

function getStore(): Map<string, Bucket> {
  if (!globalThis.__tanglawRateLimitStore) {
    globalThis.__tanglawRateLimitStore = new Map();
  }
  return globalThis.__tanglawRateLimitStore;
}

export function checkRateLimit(
  key: string,
  nowMs: number = Date.now(),
  limit: number = MAX_REQUESTS_PER_WINDOW,
  windowMs: number = WINDOW_MS
): { allowed: boolean; remaining: number; retryAfterSeconds: number } {
  const store = getStore();
  const cutoff = nowMs - windowMs;

  // Opportunistic cleanup so memory stays bounded
  if (store.size > 5000) {
    for (const [k, bucket] of store.entries()) {
      const fresh = bucket.timestamps.filter((t) => t > cutoff);
      if (fresh.length === 0) {
        store.delete(k);
      } else {
        bucket.timestamps = fresh;
      }
    }
  }

  const existing = store.get(key);
  const recent = (existing?.timestamps ?? []).filter((t) => t > cutoff);

  if (recent.length >= limit) {
    const oldest = recent[0] ?? nowMs;
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((oldest + windowMs - nowMs) / 1000)
    );
    store.set(key, { timestamps: recent });
    return { allowed: false, remaining: 0, retryAfterSeconds };
  }

  recent.push(nowMs);
  store.set(key, { timestamps: recent });

  return {
    allowed: true,
    remaining: Math.max(0, limit - recent.length),
    retryAfterSeconds: 0,
  };
}
