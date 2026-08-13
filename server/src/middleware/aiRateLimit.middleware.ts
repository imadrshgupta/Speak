import { NextFunction, Request, Response } from "express";
import AppError from "../utils/AppError";
import { HTTP_STATUS } from "../constants/httpStatus";

/**
 * In-memory sliding-window rate limiter for AI endpoints.
 *
 * Protects the shared Gemini free-tier quota (15 requests/minute and
 * 1,500 requests/day) from being exhausted by any single user or burst.
 *
 * Limits (configurable via env, defaults leave clear headroom under Google's
 * 15 RPM / 1,500 RPD quota — the sliding window can overshoot the cap slightly
 * on slow bursts, so we stay well below):
 *   AI_GLOBAL_RPM  (default 10)
 *   AI_GLOBAL_RPD  (default 1400)
 *   AI_USER_RPM    (default 8)
 *   AI_USER_RPD    (default 1000)
 */

const MINUTE_MS = 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

const GLOBAL_RPM = Number(process.env.AI_GLOBAL_RPM) || 10;
const GLOBAL_RPD = Number(process.env.AI_GLOBAL_RPD) || 1400;
const USER_RPM = Number(process.env.AI_USER_RPM) || 8;
const USER_RPD = Number(process.env.AI_USER_RPD) || 1000;

class SlidingWindowLimiter {
  private hits = new Map<string, number[]>();

  constructor(
    private readonly windowMs: number,
    private readonly max: number
  ) {}

  /** Returns the number of seconds until the oldest hit leaves the window. */
  check(key: string): { allowed: boolean; retryAfterSec: number } {
    const now = Date.now();
    const cutoff = now - this.windowMs;
    const hits = (this.hits.get(key) || []).filter((t) => t > cutoff);

    if (hits.length >= this.max) {
      this.hits.set(key, hits);
      const retryAfterSec = Math.max(1, Math.ceil((hits[0] + this.windowMs - now) / 1000));
      return { allowed: false, retryAfterSec };
    }

    hits.push(now);
    this.hits.set(key, hits);
    return { allowed: true, retryAfterSec: 0 };
  }

  /** Drop stale entries so the map doesn't grow unbounded. */
  cleanup(): void {
    const now = Date.now();
    const cutoff = now - this.windowMs;
    for (const [key, hits] of this.hits) {
      const filtered = hits.filter((t) => t > cutoff);
      if (filtered.length === 0) this.hits.delete(key);
      else this.hits.set(key, filtered);
    }
  }
}

const globalRpm = new SlidingWindowLimiter(MINUTE_MS, GLOBAL_RPM);
const globalRpd = new SlidingWindowLimiter(DAY_MS, GLOBAL_RPD);
const userRpm = new SlidingWindowLimiter(MINUTE_MS, USER_RPM);
const userRpd = new SlidingWindowLimiter(DAY_MS, USER_RPD);

// Periodically prune stale entries (unref'd so it never keeps the process alive).
setInterval(() => {
  globalRpm.cleanup();
  globalRpd.cleanup();
  userRpm.cleanup();
  userRpd.cleanup();
}, 5 * MINUTE_MS).unref();

/**
 * Express middleware. Must run AFTER `authenticate` so `req.user.id` is set.
 * Responds with 429 + Retry-After when a limit is exceeded.
 */
export function aiRateLimiter(req: Request, res: Response, next: NextFunction) {
  const userKey = `user:${req.user!.id}`;

  const globalMinute = globalRpm.check("global:minute");
  const globalDay = globalRpd.check("global:day");
  const userMinute = userRpm.check(`${userKey}:minute`);
  const userDay = userRpd.check(`${userKey}:day`);

  const blocked = [globalMinute, globalDay, userMinute, userDay]
    .filter((r) => !r.allowed)
    .sort((a, b) => b.retryAfterSec - a.retryAfterSec)[0];

  if (blocked) {
    res.setHeader("Retry-After", String(blocked.retryAfterSec));
    res.setHeader("X-RateLimit-Retry-After", String(blocked.retryAfterSec));
    return next(
      new AppError(
        `AI rate limit reached. The free Gemini tier allows 15 requests/minute and 1,500 requests/day (shared across the app). Please wait ${blocked.retryAfterSec}s and try again.`,
        HTTP_STATUS.TOO_MANY_REQUESTS
      )
    );
  }

  next();
}
