import { afterEach, describe, expect, it, vi } from "vitest";
import { consumeRateLimit } from "./rate-limit";

afterEach(() => {
  vi.useRealTimers();
});

describe("per-instance rate limiter", () => {
  it("allows requests up to the configured limit and rejects the next one", () => {
    const key = "test-limit-" + crypto.randomUUID();
    expect(consumeRateLimit(key, 2, 60_000).allowed).toBe(true);
    expect(consumeRateLimit(key, 2, 60_000).allowed).toBe(true);
    const blocked = consumeRateLimit(key, 2, 60_000);
    expect(blocked.allowed).toBe(false);
    expect(blocked.remaining).toBe(0);
    expect(blocked.retryAfterMs).toBeGreaterThan(0);
  });

  it("starts a fresh window after the prior window expires", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-22T12:00:00.000Z"));
    const key = "test-expiry-" + crypto.randomUUID();
    expect(consumeRateLimit(key, 1, 1_000).allowed).toBe(true);
    expect(consumeRateLimit(key, 1, 1_000).allowed).toBe(false);
    vi.advanceTimersByTime(1_001);
    expect(consumeRateLimit(key, 1, 1_000).allowed).toBe(true);
  });
});
