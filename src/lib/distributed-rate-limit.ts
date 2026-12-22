import { randomUUID } from "node:crypto";
import { db } from "@/lib/db";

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
