import { afterEach, describe, expect, it, vi } from "vitest";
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

  it("never activates paid providers even when their API keys and allow-list entries exist", () => {
    process.env.CLOUDFLARE_ACCOUNT_ID = "test-account";
    process.env.CLOUDFLARE_API_TOKEN = "test-token";
    process.env.OPENAI_API_KEY = "test-openai-key";
    process.env.ANTHROPIC_API_KEY = "test-anthropic-key";
    process.env.GOOGLE_AI_API_KEY = "test-google-key";
    process.env.ZULU_AUTO_PROVIDER_IDS = "cloudflare,openai,anthropic,google";
    const providers = getProviderCatalogue();
    expect(providers.find(item => item.id === "cloudflare")?.configured).toBe(true);
    expect(providers.filter(item => item.id !== "cloudflare").every(item => !item.configured)).toBe(true);
    expect(getAutoProviderCandidates("general question").map(item => item.provider.id)).toEqual(["cloudflare"]);
  });

  it("routes demanding work to the free Gemma 4 model", () => {
    process.env.CLOUDFLARE_ACCOUNT_ID = "test-account";
    process.env.CLOUDFLARE_API_TOKEN = "test-token";
    delete process.env.ZULU_AUTO_PROVIDER_IDS;
    expect(getAutoProviderCandidates("debug this TypeScript code")[0]?.model).toBe("@cf/google/gemma-4-26b-a4b-it");
    expect(getAutoProviderCandidates("solve this reasoning problem")[0]?.model).toBe("@cf/google/gemma-4-26b-a4b-it");
    expect(getAutoProviderCandidates("write a short note")[0]?.model).toBe("@cf/zai-org/glm-4.7-flash");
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
    expect(coding.map(item => item.provider.id)).toEqual(["cloudflare"]);
    expect(research.map(item => item.provider.id)).toEqual(["cloudflare"]);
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
    expect(provider?.configured).toBe(false);
  });

  it("offers Anthropic's documented current model IDs", () => {
    const provider = getProviderCatalogue().find(item => item.id === "anthropic");
    const ids = provider?.models.map(model => model.id) || [];
    expect(provider?.defaultModel).toBe("claude-sonnet-5-6");
    expect(ids).toContain("claude-haiku-5-5");
    expect(ids).toContain("claude-sonnet-5-6");
    expect(ids).toContain("claude-opus-5-6");
    expect(ids).toContain("claude-fable-5-2");
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("offers documented current Gemini model IDs only", () => {
    const provider = getProviderCatalogue().find(item => item.id === "google");
    const ids = provider?.models.map(model => model.id) || [];
    expect(provider?.defaultModel).toBe("gemini-3.8-flash");
    expect(ids).not.toContain("gemini-4-argon");
    expect(ids).toContain("gemini-3.8-flash");
    expect(ids).toContain("gemini-3.6-flash");
    expect(ids).toContain("gemini-4-hydrogen");
    expect(ids).not.toContain("gemini-3.5-flash");
    expect(ids).toContain("gemini-3.5-flash-lite");
    expect(ids).toContain("gemini-4-neon");
    expect(ids).toContain("gemini-4-carbon");
    expect(ids).toContain("gemini-helium");
    expect(ids).not.toContain("gemini-3.8-live");
    expect(new Set(ids).size).toBe(ids.length);
  });
});


describe("provider streaming adapter contracts", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    delete process.env.OPENAI_API_KEY;
    delete process.env.ANTHROPIC_API_KEY;
    delete process.env.GOOGLE_AI_API_KEY;
    delete process.env.CLOUDFLARE_API_TOKEN;
    delete process.env.CLOUDFLARE_ACCOUNT_ID;
  });

  async function collect(stream: AsyncGenerator<string>) {
    let result = "";
    for await (const chunk of stream) result += chunk;
    return result;
  }

  it("sends OpenAI-compatible streaming requests and captures usage metadata", async () => {
    process.env.OPENAI_API_KEY = "test-openai-key";
    const fetchMock = vi.fn().mockResolvedValue(new Response(
      'data: {"type":"response.output_text.delta","delta":"Hello"}\n\n' +
      'data: {"type":"response.completed","response":{"usage":{"input_tokens":7,"output_tokens":3,"total_tokens":10}}}\n\n' +
      'data: [DONE]\n\n',
      { status: 200, headers: { "Content-Type": "text/event-stream" } }
    ));
    vi.stubGlobal("fetch", fetchMock);
    const usage: Array<{inputTokens?:number;outputTokens?:number;totalTokens?:number}> = [];
    const answer = await collect((await import("./ai-providers")).streamWithProvider({
      providerId: "openai", model: "gpt-6.2-sol",
      messages: [{role:"user",content:"Hello"}],
      onUsage: value => usage.push(value)
    }));
    expect(answer).toBe("Hello");
    expect(fetchMock).toHaveBeenCalledWith("https://api.openai.com/v1/responses", expect.objectContaining({
      method: "POST",
      headers: expect.objectContaining({ Authorization: "Bearer test-openai-key" }),
      body: expect.stringContaining('"stream":true')
    }));
    expect(usage).toContainEqual({inputTokens:7,outputTokens:3,totalTokens:10});
  });

  it("keeps GLM reasoning enabled in Cloudflare streaming requests", async () => {
    process.env.CLOUDFLARE_API_TOKEN = "test-cloudflare-key";
    process.env.CLOUDFLARE_ACCOUNT_ID = "test-cloudflare-account";
    const fetchMock = vi.fn().mockResolvedValue(new Response(
      'data: {"choices":[{"delta":{"content":"Reasoned"}}]}\n\n' +
      'data: [DONE]\n\n',
      { status: 200, headers: { "Content-Type": "text/event-stream" } }
    ));
    vi.stubGlobal("fetch", fetchMock);
    const { streamWithProvider } = await import("./ai-providers");
    const answer = await collect(streamWithProvider({
      providerId: "cloudflare",
      model: "@cf/zai-org/glm-4.7-flash",
      messages: [{ role: "user", content: "Solve this carefully." }]
    }));
    expect(answer).toBe("Reasoned");
    const body = JSON.parse(fetchMock.mock.calls[0][1].body as string);
    expect(body.chat_template_kwargs.enable_thinking).toBe(true);
  });

  it("uses Anthropic Messages SSE events and accumulates reported token counts", async () => {
    process.env.ANTHROPIC_API_KEY = "test-anthropic-key";
    const fetchMock = vi.fn().mockResolvedValue(new Response(
      'data: {"type":"message_start","message":{"usage":{"input_tokens":11,"output_tokens":1}}}\n\n' +
      'data: {"type":"content_block_delta","delta":{"type":"text_delta","text":"Claude"}}\n\n' +
      'data: {"type":"message_delta","usage":{"output_tokens":4}}\n\n' +
      'data: {"type":"message_stop"}\n\n',
      { status: 200, headers: { "Content-Type": "text/event-stream" } }
    ));
    vi.stubGlobal("fetch", fetchMock);
    const usage: Array<{inputTokens?:number;outputTokens?:number;totalTokens?:number}> = [];
    const answer = await collect((await import("./ai-providers")).streamWithProvider({
      providerId: "anthropic", model: "claude-sonnet-5-5",
      messages: [{role:"system",content:"Be helpful"},{role:"user",content:"Hello"}],
      onUsage: value => usage.push(value)
    }));
    expect(answer).toBe("Claude");
    expect(fetchMock).toHaveBeenCalledWith("https://api.anthropic.com/v1/messages", expect.objectContaining({
      method: "POST",
      headers: expect.objectContaining({ "x-api-key": "test-anthropic-key" }),
      body: expect.stringContaining('"stream":true')
    }));
    expect(usage).toContainEqual({inputTokens:11});
    expect(usage).toContainEqual({outputTokens:4});
  });

  it("uses Gemini streaming endpoint and records usage metadata", async () => {
    process.env.GOOGLE_AI_API_KEY = "test-google-key";
    const fetchMock = vi.fn().mockResolvedValue(new Response(
      'data: {"candidates":[{"content":{"parts":[{"text":"Gemini"}]}}],"usageMetadata":{"promptTokenCount":5,"candidatesTokenCount":2,"totalTokenCount":7}}\n\n',
      { status: 200, headers: { "Content-Type": "text/event-stream" } }
    ));
    vi.stubGlobal("fetch", fetchMock);
    const usage: Array<{inputTokens?:number;outputTokens?:number;totalTokens?:number}> = [];
    const answer = await collect((await import("./ai-providers")).streamWithProvider({
      providerId: "google", model: "gemini-4-carbon",
      messages: [{role:"user",content:"Hello"}],
      onUsage: value => usage.push(value)
    }));
    expect(answer).toBe("Gemini");
    expect(String(fetchMock.mock.calls[0][0])).toContain("/models/gemini-4-carbon:streamGenerateContent?alt=sse");
    expect(usage).toContainEqual({inputTokens:5,outputTokens:2,totalTokens:7});
  });
  it("encodes image and PDF content for the OpenAI Responses API", async () => {
    process.env.OPENAI_API_KEY = "test-openai-key";
    const fetchMock = vi.fn().mockResolvedValue(new Response(
      'data: {"type":"response.output_text.delta","delta":"Read"}\\n\\n' +
      'data: [DONE]\\n\\n',
      { status: 200, headers: { "Content-Type": "text/event-stream" } }
    ));
    vi.stubGlobal("fetch", fetchMock);
    const { streamWithProvider } = await import("./ai-providers");
    await collect(streamWithProvider({
      providerId: "openai",
      model: "gpt-6-luna",
      messages: [{ role: "user", content: [
        { type: "text", text: "Review these files." },
        { type: "image", name: "photo.png", mimeType: "image/png", dataBase64: "iVBORw0KGgo=" },
        { type: "document", name: "report.pdf", mimeType: "application/pdf", dataBase64: "JVBERi0xLjQK" }
      ] }]
    }));
    const body = JSON.parse(fetchMock.mock.calls[0][1].body as string);
    expect(body.input[0].content[1].type).toBe("input_image");
    expect(body.input[0].content[2].type).toBe("input_file");
    expect(body.input[0].content[2].filename).toBe("report.pdf");
  });

  it("encodes image and PDF content for Anthropic Messages", async () => {
    process.env.ANTHROPIC_API_KEY = "test-anthropic-key";
    const fetchMock = vi.fn().mockResolvedValue(new Response(
      'data: {"type":"content_block_delta","delta":{"type":"text_delta","text":"Read"}}\\n\\n' +
      'data: {"type":"message_stop"}\\n\\n',
      { status: 200, headers: { "Content-Type": "text/event-stream" } }
    ));
    vi.stubGlobal("fetch", fetchMock);
    const { streamWithProvider } = await import("./ai-providers");
    await collect(streamWithProvider({
      providerId: "anthropic",
      model: "claude-sonnet-5-6",
      messages: [{ role: "user", content: [
        { type: "text", text: "Review these files." },
        { type: "image", name: "photo.png", mimeType: "image/png", dataBase64: "iVBORw0KGgo=" },
        { type: "document", name: "report.pdf", mimeType: "application/pdf", dataBase64: "JVBERi0xLjQK" }
      ] }]
    }));
    const body = JSON.parse(fetchMock.mock.calls[0][1].body as string);
    expect(body.messages[0].content[1].type).toBe("image");
    expect(body.messages[0].content[2].type).toBe("document");
    expect(body.messages[0].content[2].title).toBe("report.pdf");
  });

  it("encodes image and PDF content for Gemini inline data", async () => {
    process.env.GOOGLE_AI_API_KEY = "test-google-key";
    const fetchMock = vi.fn().mockResolvedValue(new Response(
      'data: {"candidates":[{"content":{"parts":[{"text":"Read"}]}}]}\\n\\n',
      { status: 200, headers: { "Content-Type": "text/event-stream" } }
    ));
    vi.stubGlobal("fetch", fetchMock);
    const { streamWithProvider } = await import("./ai-providers");
    await collect(streamWithProvider({
      providerId: "google",
      model: "gemini-3.8-flash",
      messages: [{ role: "user", content: [
        { type: "text", text: "Review these files." },
        { type: "image", name: "photo.png", mimeType: "image/png", dataBase64: "iVBORw0KGgo=" },
        { type: "document", name: "report.pdf", mimeType: "application/pdf", dataBase64: "JVBERi0xLjQK" }
      ] }]
    }));
    const body = JSON.parse(fetchMock.mock.calls[0][1].body as string);
    expect(body.contents[0].parts[1].inlineData.mimeType).toBe("image/png");
    expect(body.contents[0].parts[2].inlineData.mimeType).toBe("application/pdf");
  });

  it("refuses image/PDF data on the text-only Cloudflare adapter", async () => {
    process.env.CLOUDFLARE_API_TOKEN = "test-token";
    process.env.CLOUDFLARE_ACCOUNT_ID = "test-account";
    const { streamWithProvider } = await import("./ai-providers");
    await expect(collect(streamWithProvider({
      providerId: "cloudflare",
      model: "@cf/zai-org/glm-4.7-flash",
      messages: [{ role: "user", content: [
        { type: "text", text: "Review this." },
        { type: "image", name: "photo.png", mimeType: "image/png", dataBase64: "iVBORw0KGgo=" }
      ] }]
    }))).rejects.toThrow("does not accept image or PDF attachments");
  });

});
