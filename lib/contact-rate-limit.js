import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";

const localRequests = new Map();
let sharedRateLimiter;

function getSharedRateLimiter() {
  if (!process.env.UPSTASH_REDIS_REST_URL || !process.env.UPSTASH_REDIS_REST_TOKEN) return null;
  sharedRateLimiter ??= new Ratelimit({
    redis: Redis.fromEnv(),
    limiter: Ratelimit.slidingWindow(5, "15 m"),
    analytics: true,
    prefix: "millesime-auto:contact",
  });
  return sharedRateLimiter;
}

export async function checkContactRateLimit(identifier) {
  const shared = getSharedRateLimiter();
  if (shared) {
    try {
      const result = await shared.limit(identifier);
      return { success: result.success, limitConfigured: true };
    } catch {
      // Never bypass rate limiting in production when Redis is unavailable.
      if (process.env.NODE_ENV === "production") return { success: false, limitConfigured: false };
    }
  }

  if (process.env.NODE_ENV === "production") return { success: false, limitConfigured: false };

  const now = Date.now();
  const previous = localRequests.get(identifier) ?? [];
  const recent = previous.filter((timestamp) => now - timestamp < 15 * 60 * 1000);
  if (recent.length >= 5) return { success: false, limitConfigured: true };
  recent.push(now);
  localRequests.set(identifier, recent);
  return { success: true, limitConfigured: true };
}
