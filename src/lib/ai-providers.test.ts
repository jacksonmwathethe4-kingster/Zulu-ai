import { afterEach, describe, expect, it } from "vitest";
import { getAutoProviderCandidates, getProviderCatalogue, routeTask } from "./ai-providers";

const keys = [
  "CLOUDFLARE_ACCOUNT_ID", "CLOUDFLARE_API_TOKEN",
  "OPENAI_API_KEY", "ANTHROPIC_API_KEY", "GOOGLE_AI_API_KEY",
  "ZULU_AUTO_PROVIDER_IDS"
] as const;
const original = Object.fromEntries(keys.map(key => [key, process.env[key]]));

afterEach(() => {
  for (const key of keys) {
    const value = original[key];
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
});

describe("provider readiness and automatic routing", () => {
  it("reports providers as unconfigured when server keys are absent", () => {
    for (const key of keys) delete process.env[key];
    const providers = getProviderCatalogue();
    expect(providers.every(provider => !provider.configured)).toBe(true);
  });

  it("keeps automatic routing limited to the default free provider", () => {
    process.env.CLOUDFLARE_ACCOUNT_ID = "test-account";
    process.env.CLOUDFLARE_API_TOKEN = "test-token";
    process.env.OPENAI_API_KEY = "test-openai-key";
    process.env.ANTHROPIC_API_KEY = "test-anthropic-key";
    process.env.GOOGLE_AI_API_KEY = "test-google-key";
    delete process.env.ZULU_AUTO_PROVIDER_IDS;

    const candidates = getAutoProviderCandidates("write a short note");
    expect(candidates.map(item => item.provider.id)).toEqual(["cloudflare"]);
  });

  it("prioritizes task-appropriate providers only when explicitly allow-listed", () => {
    process.env.CLOUDFLARE_ACCOUNT_ID = "test-account";
    process.env.CLOUDFLARE_API_TOKEN = "test-token";
    process.env.OPENAI_API_KEY = "test-openai-key";
    process.env.ANTHROPIC_API_KEY = "test-anthropic-key";
    process.env.GOOGLE_AI_API_KEY = "test-google-key";
    process.env.ZULU_AUTO_PROVIDER_IDS = "cloudflare,openai,anthropic,google";

    const coding = getAutoProviderCandidates("debug this TypeScript code");
    const research = getAutoProviderCandidates("research the latest sources");
    expect(coding.map(item => item.provider.id)).toEqual(["anthropic", "openai", "cloudflare", "google"]);
    expect(research.map(item => item.provider.id)).toEqual(["google", "openai", "anthropic", "cloudflare"]);
    expect(routeTask("research the latest sources")?.taskType).toBe("research");
  });

  it("does not route to a provider just because a key variable is set when it is not allow-listed", () => {
    process.env.OPENAI_API_KEY = "test-openai-key";
    process.env.ZULU_AUTO_PROVIDER_IDS = "cloudflare";
    expect(getAutoProviderCandidates("general question")).toEqual([]);
  });
});

describe("current provider model catalogue", () => {
  it("offers current OpenAI model IDs", () => {
    const provider = getProviderCatalogue().find(item => item.id === "openai");
    expect(provider?.models.map(model => model.id)).toContain("gpt-6.3-astra");
    expect(provider?.models.map(model => model.id)).toContain("gpt-6.1-terra");
  });

  it("offers Anthropic's documented current model IDs", () => {
    const provider = getProviderCatalogue().find(item => item.id === "anthropic");
    const ids = provider?.models.map(model => model.id) || [];
    expect(provider?.defaultModel).toBe("claude-sonnet-5-5");
    expect(ids).toContain("claude-haiku-5-5");
    expect(ids).toContain("claude-sonnet-5-5");
    expect(ids).toContain("claude-opus-5-5");
    expect(ids).toContain("claude-fable-5-2");
    expect(ids).not.toContain("claude-sonnet-5-6");
    expect(ids).not.toContain("claude-opus-5-6");
  });

  it("offers documented current Gemini model IDs only", () => {
    const provider = getProviderCatalogue().find(item => item.id === "google");
    const ids = provider?.models.map(model => model.id) || [];
    expect(provider?.defaultModel).toBe("gemini-4-argon");
    expect(ids).toContain("gemini-4-argon");
    expect(ids).toContain("gemini-3.8-flash");
    expect(ids).toContain("gemini-3.5-flash-lite");
    expect(ids).not.toContain("gemini-4-neon");
    expect(ids).not.toContain("gemini-4-carbon");
    expect(ids).not.toContain("gemini-helium");
    expect(ids).not.toContain("gemini-3.8-live");
    expect(new Set(ids).size).toBe(ids.length);
  });
});
