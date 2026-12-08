import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";

/**
 * RATE LIMITING with Upstash Redis
 *
 * WHY THESE NUMBERS?
 * Our Gemini free tier allows ~10 RPM and ~1,500 RPD. We want to:
 * 1. Protect against abuse if someone finds the deployed URL
 * 2. Leave headroom so our own use isn't blocked
 *
 * Sliding window: 5 requests per 10 minutes per IP.
 * - That's 30/hour max, or 720/day if someone hammers it nonstop.
 * - In practice, normal use is ~2-5 requests per session.
 * - Gemini's own limit (10 RPM) is the ultimate backstop.
 *
 * WHY SLIDING WINDOW?
 * - "Fixed window" resets at a specific time boundary (e.g. every 10 min on the clock).
 *   A user could make 5 requests at 9:59 and 5 more at 10:01 = 10 in 2 minutes.
 * - "Sliding window" tracks the actual 10-minute window from each request,
 *   so the limit is always enforced smoothly. Slightly more expensive in Redis
 *   operations, but Upstash free tier (10K commands/day) handles it easily.
 *
 * GRACEFUL DEGRADATION:
 * If KV_REST_API_URL or KV_REST_API_TOKEN is missing (local dev, tests),
 * we skip rate limiting with a console warning instead of crashing.
 */

type RateLimitResult =
  | { allowed: true }
  | { allowed: false; retryAfterSeconds: number };

let ratelimit: Ratelimit | null = null;

function getRateLimiter(): Ratelimit | null {
  if (ratelimit) return ratelimit;

  const url = process.env.KV_REST_API_URL;
  const token = process.env.KV_REST_API_TOKEN;

  if (!url || !token) {
    console.warn(
      "[rate-limit] KV_REST_API_URL or KV_REST_API_TOKEN is missing. " +
        "Rate limiting is DISABLED. Set these env vars in production."
    );
    return null;
  }

  ratelimit = new Ratelimit({
    redis: new Redis({ url, token }),
    limiter: Ratelimit.slidingWindow(5, "10 m"),
    analytics: false,
    prefix: "apply-assistant",
  });

  return ratelimit;
}

/**
 * Check if a request from the given IP is allowed.
 *
 * Returns { allowed: true } or { allowed: false, retryAfterSeconds }.
 * If Redis is not configured, always allows (local dev / tests).
 */
export async function checkRateLimit(ip: string): Promise<RateLimitResult> {
  const limiter = getRateLimiter();

  // No Redis configured → allow everything (local dev, tests)
  if (!limiter) {
    return { allowed: true };
  }

  const { success, reset } = await limiter.limit(ip);

  if (success) {
    return { allowed: true };
  }

  // `reset` is a Unix timestamp (ms) when the window resets.
  const retryAfterSeconds = Math.ceil((reset - Date.now()) / 1000);
  return {
    allowed: false,
    retryAfterSeconds: Math.max(1, retryAfterSeconds),
  };
}

/**
 * Build a 429 Response with the proper headers and a JSON body.
 * Used by all API routes when rate limit is exceeded.
 */
export function rateLimitResponse(retryAfterSeconds: number): Response {
  return Response.json(
    {
      error: "Too many requests. Please try again later.",
      retryAfterSeconds,
    },
    {
      status: 429,
      headers: {
        "Retry-After": String(retryAfterSeconds),
      },
    }
  );
}
