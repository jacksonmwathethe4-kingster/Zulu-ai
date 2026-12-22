import { randomUUID } from "node:crypto";
import { db } from "@/lib/db";

type WindowState = { count: number; resetAt: number };
const windows = new Map<string, WindowState>();

export function consumeRateLimit(key: string, limit: number, windowMs: number) {
  const now = Date.now();
  const current = windows.get(key);
  if (!current || current.resetAt <= now) {
    windows.set(key, { count: 1, resetAt: now + windowMs });
    if (windows.size > 5000) {
      for (const [entry, state] of windows) if (state.resetAt <= now) windows.delete(entry);
    }
    return { allowed: true, remaining: Math.max(0, limit - 1), retryAfterMs: 0 };
  }
  if (current.count >= limit) {
    return { allowed: false, remaining: 0, retryAfterMs: Math.max(0, current.resetAt - now) };
  }
  current.count += 1;
  return { allowed: true, remaining: Math.max(0, limit - current.count), retryAfterMs: 0 };
}

export async function consumeDistributedRateLimit(key: string, limit: number, windowMs: number) {
  const now = Date.now();
  const windowStart = new Date(Math.floor(now / windowMs) * windowMs);
  const timestamp = new Date(now);
  const rows = await db.$queryRaw<Array<{ count: number }>>`
    INSERT INTO "RateLimitBucket" ("id", "key", "windowStart", "count", "updatedAt")
    VALUES (${randomUUID()}, ${key}, ${windowStart}, 1, ${timestamp})
    ON CONFLICT ("key", "windowStart")
    DO UPDATE SET
      "count" = "RateLimitBucket"."count" + 1,
      "updatedAt" = EXCLUDED."updatedAt"
    RETURNING "count"
  `;
  const count = Number(rows[0]?.count ?? 0);
  if (count === 1) {
    await db.rateLimitBucket.deleteMany({
      where: { windowStart: { lt: new Date(now - 48 * 60 * 60 * 1000) } }
    }).catch(() => undefined);
  }
  const retryAfterMs = Math.max(0, windowStart.getTime() + windowMs - now);
  return {
    allowed: count > 0 && count <= limit,
    remaining: Math.max(0, limit - count),
    retryAfterMs: count > limit ? retryAfterMs : 0
  };
}
