import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { estimateAiRequestCostUsd, estimateInputTokens, getDailySpendCapUsd } from "./ai-budget-estimates";

const mocks = vi.hoisted(() => ({
  transaction: vi.fn(),
  update: vi.fn()
}));

vi.mock("@/lib/db", () => ({
  db: {
    $transaction: mocks.transaction,
    aiBudgetReservation: { update: mocks.update }
  }
}));

import { withAiBudget } from "./ai-budget";

describe("daily AI budget estimates", () => {
  beforeEach(() => {
    mocks.transaction.mockImplementation(async (callback: (tx: unknown) => unknown) => {
      const tx = {
        $queryRaw: vi.fn().mockResolvedValue([{ locked: true }]),
        aiBudgetReservation: {
          aggregate: vi.fn().mockResolvedValue({ _sum: { amountUsd: 0 } }),
          create: vi.fn().mockResolvedValue({ id: "reservation-1" })
        }
      };
      return callback(tx);
    });
    mocks.update.mockResolvedValue({});
  });

  afterEach(() => {
    vi.clearAllMocks();
    delete process.env.ZULU_DAILY_SPEND_CAP_USD;
  });

  it("settles the reservation even when the provider operation fails", async () => {
    process.env.ZULU_DAILY_SPEND_CAP_USD = "10";
    await expect(withAiBudget({
      ownerId: "test-user",
      providerId: "cloudflare",
      model: "@cf/zai-org/glm-4.7-flash",
      messages: [{ role: "user", content: "Hello" }],
      reason: "test"
    }, async () => {
      throw new Error("provider failed");
    })).rejects.toThrow("provider failed");

    expect(mocks.update).toHaveBeenCalledWith({
      where: { id: "reservation-1" },
      data: { status: "settled", settledAt: expect.any(Date) }
    });
  });

  it("estimates text input and reserves the configured output ceiling", () => {
    const result = estimateAiRequestCostUsd({
      providerId: "cloudflare",
      model: "@cf/zai-org/glm-4.7-flash",
      messages: [{ role: "user", content: "Hello world" }],
      maxOutputTokens: 2048
    });
    expect(result.inputTokens).toBeGreaterThan(0);
    expect(result.outputTokens).toBe(2048);
    expect(result.estimatedUsd).toBeGreaterThan(0);
  });

  it("accounts for image and PDF payloads in the input estimate", () => {
    const textOnly = estimateInputTokens([{ role: "user", content: "Describe this." }]);
    const withImage = estimateInputTokens([{ role: "user", content: [
      { type: "text", text: "Describe this." },
      { type: "image", dataBase64: "aGVsbG8=" }
    ] }]);
    const withPdf = estimateInputTokens([{ role: "user", content: [
      { type: "text", text: "Summarize this." },
      { type: "document", dataBase64: "YQ==".repeat(1000) }
    ] }]);
    expect(withImage).toBeGreaterThan(textOnly);
    expect(withPdf).toBeGreaterThan(textOnly);
  });

  it("has a verified budget estimate for the free Gemma 4 model", () => {
    const result = estimateAiRequestCostUsd({
      providerId: "cloudflare",
      model: "@cf/google/gemma-4-26b-a4b-it",
      messages: [{ role: "user", content: "Reason through this carefully." }]
    });
    expect(result.estimatedUsd).toBeGreaterThan(0);
  });

  it("fails closed when a model has no verified price", () => {
    expect(() => estimateAiRequestCostUsd({
      providerId: "cloudflare",
      model: "unlisted-model",
      messages: [{ role: "user", content: "hello" }]
    })).toThrow("No verified cost rate");
  });

  it("uses a safe default and accepts a configured cap", () => {
    expect(getDailySpendCapUsd()).toBe(0.055);
    process.env.ZULU_DAILY_SPEND_CAP_USD = "0.10";
    expect(getDailySpendCapUsd()).toBe(0.055);
    process.env.ZULU_DAILY_SPEND_CAP_USD = "0.01";
    expect(getDailySpendCapUsd()).toBe(0.01);
  });
});
