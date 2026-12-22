import { afterEach, describe, expect, it } from "vitest";
import { estimateAiRequestCostUsd, estimateInputTokens, getDailySpendCapUsd } from "./ai-budget-estimates";

describe("daily AI budget estimates", () => {
  afterEach(() => {
    delete process.env.ZULU_DAILY_SPEND_CAP_USD;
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

  it("fails closed when a model has no verified price", () => {
    expect(() => estimateAiRequestCostUsd({
      providerId: "cloudflare",
      model: "unlisted-model",
      messages: [{ role: "user", content: "hello" }]
    })).toThrow("No verified cost rate");
  });

  it("uses a safe default and accepts a configured cap", () => {
    expect(getDailySpendCapUsd()).toBe(0.25);
    process.env.ZULU_DAILY_SPEND_CAP_USD = "0.10";
    expect(getDailySpendCapUsd()).toBe(0.1);
  });
});
