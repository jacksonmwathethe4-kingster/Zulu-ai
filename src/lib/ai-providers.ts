export type ProviderId = "cloudflare" | "openai" | "anthropic" | "google";

export type ProviderModel = { id: string; label: string };
export type ProviderDefinition = {
  id: ProviderId;
  name: string;
  configured: boolean;
  defaultModel: string;
  models: ProviderModel[];
};

const definitions: Record<ProviderId, { name: string; key: string; defaultModel: string; models: ProviderModel[] }> = {
  cloudflare: {
    name: "Cloudflare Workers AI",
    key: "CLOUDFLARE_API_TOKEN",
    defaultModel: "@cf/zai-org/glm-4.7-flash",
    models: [
      { id: "@cf/zai-org/glm-4.7-flash", label: "GLM-4.7-Flash · fast reasoning" },
      { id: "@cf/google/gemma-4-26b-a4b-it", label: "Gemma 4 26B · advanced reasoning" }
    ]
  },
  openai: {
    name: "OpenAI",
    key: "OPENAI_API_KEY",
    defaultModel: "gpt-6-luna",
    models: [
      { id: "gpt-6-luna", label: "GPT-6 Luna · efficient" },
      { id: "gpt-6.1-terra", label: "GPT-6.1 Terra · fast reasoning" },
      { id: "gpt-6.2-sol", label: "GPT-6.2 Sol · balanced" },
      { id: "gpt-6.3-astra", label: "GPT-6.3 Astra · flagship" }
    ]
  },
  anthropic: {
    name: "Anthropic Claude",
    key: "ANTHROPIC_API_KEY",
    defaultModel: "claude-sonnet-5-6",
    models: [
      { id: "claude-haiku-5-5", label: "Claude Haiku 5.5 · efficient" },
      { id: "claude-sonnet-5-6", label: "Claude Sonnet 5.6 · advanced" },
      { id: "claude-opus-5-6", label: "Claude Opus 5.6 · flagship" },
      { id: "claude-fable-5-2", label: "Claude Fable 5.2 · deep reasoning" }
    ]
  },
  google: {
    name: "Google Gemini",
    key: "GOOGLE_AI_API_KEY",
    defaultModel: "gemini-3.8-flash",
    models: [
      { id: "gemini-3.5-flash-lite", label: "Gemini 3.5 Flash-Lite · efficient" },
      { id: "gemini-3.6-flash", label: "Gemini 3.6 Flash · balanced" },
      { id: "gemini-3.8-flash", label: "Gemini 3.8 Flash · stable" },
      { id: "gemini-4-hydrogen", label: "Gemini 4 Hydrogen · efficient" },
      { id: "gemini-4-neon", label: "Gemini 4 Neon · advanced" },
      { id: "gemini-4-carbon", label: "Gemini 4 Carbon · flagship" },
      { id: "gemini-helium", label: "Gemini Helium · agentic" }
    ]
  }
};

function isConfigured(id: ProviderId) {
  // Free-only mode: ignore paid-provider credentials even if they exist on the
  // server. This prevents accidental OpenAI/Anthropic/Gemini API charges.
  if (id !== "cloudflare") return false;
  return Boolean(process.env.CLOUDFLARE_ACCOUNT_ID && process.env.CLOUDFLARE_API_TOKEN);
}

export function getProviderCatalogue() {
  return (Object.keys(definitions) as ProviderId[]).map(id => {
    const configuredModel = process.env[id === "cloudflare" ? "CLOUDFLARE_AI_MODEL" : id === "openai" ? "OPENAI_MODEL" : id === "anthropic" ? "ANTHROPIC_MODEL" : "GOOGLE_AI_MODEL"]
      || (id === "cloudflare" ? process.env.AI_MODEL : undefined);
    const defaultModel = definitions[id].models.some(model => model.id === configuredModel)
      ? configuredModel as string
      : definitions[id].defaultModel;
    return {
      id,
      name: definitions[id].name,
      configured: isConfigured(id),
      defaultModel,
      models: definitions[id].models
    };
  });
}

export type AutoTaskType = "coding" | "research" | "writing" | "reasoning" | "general";

export function getAutoProviderCandidates(message: string) {
  const catalogue = getProviderCatalogue();
  const allowed = (process.env.ZULU_AUTO_PROVIDER_IDS || "cloudflare")
    .split(",").map(value => value.trim().toLowerCase()).filter(Boolean);
  const available = catalogue.filter(provider => provider.configured && allowed.includes(provider.id));
  if (!available.length) return [];

  const text = message.toLowerCase();
  const taskType: AutoTaskType = /\b(code|coding|program|programming|debug|bug|typescript|javascript|python|sql|api|repository|repo|build an app)\b/.test(text)
    ? "coding"
    : /\b(research|sources|citation|cite|investigate|latest|current|compare evidence|fact check)\b/.test(text)
      ? "research"
      : /\b(write|rewrite|draft|edit|polish|story|email|proposal|essay|copy)\b/.test(text)
        ? "writing"
        : /\b(prove|derive|analyze|analyse|strategy|architecture|trade.?off|solve|reason)\b/.test(text)
          ? "reasoning" : "general";
  const priorities: Record<AutoTaskType, ProviderId[]> = {
    coding: ["anthropic", "openai", "cloudflare", "google"],
    research: ["google", "openai", "anthropic", "cloudflare"],
    writing: ["anthropic", "google", "openai", "cloudflare"],
    reasoning: ["anthropic", "openai", "google", "cloudflare"],
    general: ["cloudflare", "openai", "anthropic", "google"]
  };
  return priorities[taskType]
    .map(id => available.find(item => item.id === id))
    .filter((provider): provider is ProviderDefinition => Boolean(provider))
    .map(provider => ({
      provider,
      taskType,
      // Use Gemma 4's documented reasoning/coding strengths for demanding work;
      // keep GLM-4.7-Flash as the efficient everyday default.
      model: provider.id === "cloudflare" && ["coding", "research", "reasoning"].includes(taskType)
        ? "@cf/google/gemma-4-26b-a4b-it"
        : provider.defaultModel
    }));
}

export function routeTask(message: string) {
  return getAutoProviderCandidates(message)[0] || null;
}

export function resolveProvider(requested?: string) {
  const catalogue = getProviderCatalogue();
  const preferred = requested && ["cloudflare", "openai", "anthropic", "google"].includes(requested)
    ? requested as ProviderId
    : (process.env.ZULU_DEFAULT_PROVIDER as ProviderId | undefined);
  return catalogue.find(item => item.id === preferred && item.configured)
    || catalogue.find(item => item.id === "cloudflare" && item.configured)
    || catalogue.find(item => item.configured)
    || null;
}

export async function generateWithProvider(input: {
  providerId: ProviderId;
  model: string;
  messages: Array<{ role: string; content: string }>;
}): Promise<string> {
  const { providerId, model, messages } = input;
  let response: Response;
  if (providerId === "openai") {
    const key = process.env.OPENAI_API_KEY;
    if (!key) throw new Error("OpenAI is not configured on the server.");
    response = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
      body: JSON.stringify({ model, input: messages, stream: false, max_output_tokens: 2048 }),
      signal: AbortSignal.timeout(90000)
    });
    if (!response.ok) {
      const detail = await response.json().catch(() => ({})) as { error?: { message?: string; code?: string } };
      const reason = detail.error?.message || detail.error?.code || `HTTP ${response.status}`;
      throw new Error(`OpenAI request failed (${reason}). Check the API key, model access and account quota.`);
    }
    const data = await response.json();
    const text = typeof data.output_text === "string" ? data.output_text : (data.output || [])
      .flatMap((item: { content?: Array<{ type?: string; text?: string }> }) => item.content || [])
      .filter((part: { type?: string }) => part.type === "output_text")
      .map((part: { text?: string }) => part.text || "").join("");
    if (!text.trim()) throw new Error("OpenAI returned no readable text.");
    return text.trim();
  }

  if (providerId === "cloudflare") {
    const key = process.env.CLOUDFLARE_API_TOKEN;
    const base = `https://api.cloudflare.com/client/v4/accounts/${process.env.CLOUDFLARE_ACCOUNT_ID}/ai/v1`;
    if (!key || !process.env.CLOUDFLARE_ACCOUNT_ID) throw new Error("Cloudflare is not configured on the server.");
    response = await fetch(`${base}/chat/completions`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
      body: JSON.stringify({
        model, messages, stream: false, max_completion_tokens: 2048,
        ...(model === "@cf/zai-org/glm-4.7-flash" ? { chat_template_kwargs: { enable_thinking: true } } : {})
      }),
      signal: AbortSignal.timeout(90000)
    });
    if (!response.ok) {
      const detail = await response.json().catch(() => ({})) as { error?: { message?: string; code?: string } };
      const reason = detail.error?.message || detail.error?.code || `HTTP ${response.status}`;
      throw new Error(`Cloudflare request failed (${reason}). Check its key, model access and account quota.`);
    }
    const data = await response.json();
    const text = data.choices?.[0]?.message?.content;
    if (typeof text !== "string" || !text.trim()) throw new Error("Cloudflare returned no readable text.");
    return text.trim();
  }

  if (providerId === "anthropic") {
    const key = process.env.ANTHROPIC_API_KEY;
    if (!key) throw new Error("Anthropic is not configured on the server.");
    const systemMessage = messages.find(message => message.role === "system");
    const system = typeof systemMessage?.content === "string" ? systemMessage.content : "";
    const conversation = messages.filter(message => message.role !== "system").map(message => ({
      role: message.role === "assistant" ? "assistant" : "user",
      content: Array.isArray(message.content) ? message.content.map(part => {
        if (part.type === "text") return { type: "text", text: part.text };
        if (part.type === "image") return {
          type: "image",
          source: { type: "base64", media_type: part.mimeType, data: part.dataBase64 }
        };
        return {
          type: "document",
          title: part.name,
          source: { type: "base64", media_type: part.mimeType, data: part.dataBase64 }
        };
      }) : message.content
    }));
    response = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-api-key": key, "anthropic-version": "2023-06-01" },
      body: JSON.stringify({ model, max_tokens: 2048, system, messages: conversation }),
      signal: AbortSignal.timeout(90000)
    });
    if (!response.ok) throw new Error("Anthropic rejected the request. Check its key, model and quota.");
    const data = await response.json();
    const text = Array.isArray(data.content) ? data.content.filter((part: { type?: string }) => part.type === "text").map((part: { text?: string }) => part.text || "").join("") : "";
    if (!text.trim()) throw new Error("Claude returned no readable text.");
    return text.trim();
  }

  const key = process.env.GOOGLE_AI_API_KEY;
  if (!key) throw new Error("Google Gemini is not configured on the server.");
  const systemMessage = messages.find(message => message.role === "system");
  const system = typeof systemMessage?.content === "string" ? systemMessage.content : "";
  const contents = messages.filter(message => message.role !== "system").map(message => ({
    role: message.role === "assistant" ? "model" : "user",
    parts: Array.isArray(message.content) ? message.content.map(part =>
      part.type === "text"
        ? { text: part.text }
        : { inlineData: { mimeType: part.mimeType, data: part.dataBase64 } }
    ) : [{ text: message.content }]
  }));
  response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": key },
    body: JSON.stringify({
      ...(system ? { systemInstruction: { parts: [{ text: system }] } } : {}),
      contents,
      generationConfig: { maxOutputTokens: 2048 }
    }),
    signal: AbortSignal.timeout(90000)
  });
  if (!response.ok) throw new Error("Google Gemini rejected the request. Check its key, model and quota.");
  const data = await response.json();
  const text = data.candidates?.[0]?.content?.parts?.map((part: { text?: string }) => part.text || "").join("") || "";
  if (!text.trim()) throw new Error("Gemini returned no readable text.");
  return text.trim();
}

export type ChatContentPart =
  | { type: "text"; text: string }
  | { type: "image" | "document"; name: string; mimeType: string; dataBase64: string };
type ChatMessage = { role: string; content: string | ChatContentPart[] };
export type ProviderUsage = { inputTokens?: number; outputTokens?: number; totalTokens?: number };
type UsageCallback = (usage: ProviderUsage) => void;

async function* readSse(
  response: Response,
  extract: (payload: unknown) => string | null,
  onPayload?: (payload: unknown) => void
): AsyncGenerator<string> {
  if (!response.ok) {
    const detail = await response.json().catch(() => ({})) as { error?: { message?: string; code?: string } };
    const reason = detail.error?.message || detail.error?.code || `HTTP ${response.status}`;
    throw new Error(`The AI provider request failed (${reason}). Check the key, model and account quota.`);
  }
  if (!response.body) throw new Error("The provider returned an empty stream.");
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  try {
    while (true) {
      const { done, value } = await reader.read();
      buffer += decoder.decode(value || new Uint8Array(), { stream: !done });
      buffer = buffer.replace(/\r\n/g, "\n");
      if (done) buffer += "\n\n";
      let boundary = buffer.indexOf("\n\n");
      while (boundary !== -1) {
        const block = buffer.slice(0, boundary);
        buffer = buffer.slice(boundary + 2);
        for (const line of block.split("\n")) {
          if (!line.startsWith("data:")) continue;
          const data = line.slice(5).trim();
          if (!data || data === "[DONE]") continue;
          let payload: unknown;
          try { payload = JSON.parse(data); } catch { continue; }
          onPayload?.(payload);
          const text = extract(payload);
          if (text) yield text;
        }
        boundary = buffer.indexOf("\n\n");
      }
      if (done) break;
    }
  } finally {
    reader.releaseLock();
  }
}

export async function* streamWithProvider(input: {
  providerId: ProviderId;
  model: string;
  messages: ChatMessage[];
  onUsage?: UsageCallback;
}): AsyncGenerator<string> {
  const { providerId, model, messages, onUsage } = input;
  let response: Response;
  if (providerId === "openai") {
    const key = process.env.OPENAI_API_KEY;
    if (!key) throw new Error("OpenAI is not configured on the server.");
    response = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
      body: JSON.stringify({
        model,
        input: messages.map(message => ({
          role: message.role,
          content: typeof message.content === "string" ? message.content : message.content.map(part =>
            part.type === "text"
              ? { type: "input_text", text: part.text }
              : part.type === "image"
                ? { type: "input_image", image_url: "data:" + part.mimeType + ";base64," + part.dataBase64 }
                : { type: "input_file", filename: part.name, file_data: "data:" + part.mimeType + ";base64," + part.dataBase64 }
          )
        })),
        stream: true,
        max_output_tokens: 2048
      }),
      signal: AbortSignal.timeout(90000)
    });
    yield* readSse(response, payload => {
      const data = payload as { type?: string; delta?: string; error?: { message?: string }; response?: { error?: { message?: string }; usage?: { input_tokens?: number; output_tokens?: number; total_tokens?: number } } };
      if (data.type === "error" || data.type === "response.failed") {
        throw new Error(data.error?.message || data.response?.error?.message || "OpenAI response failed. Check the API key, model and account quota.");
      }
      if (data.type === "response.output_text.delta" && typeof data.delta === "string") return data.delta;
      return null;
    }, payload => {
      const data = payload as { type?: string; response?: { usage?: { input_tokens?: number; output_tokens?: number; total_tokens?: number } } };
      const usage = data.type === "response.completed" ? data.response?.usage : undefined;
      if (usage) onUsage?.({ inputTokens: usage.input_tokens, outputTokens: usage.output_tokens, totalTokens: usage.total_tokens });
    });
    return;
  }

  if (providerId === "cloudflare") {
    const key = process.env.CLOUDFLARE_API_TOKEN;
    const base = `https://api.cloudflare.com/client/v4/accounts/${process.env.CLOUDFLARE_ACCOUNT_ID}/ai/v1`;
    if (!key || !process.env.CLOUDFLARE_ACCOUNT_ID) throw new Error("Cloudflare is not configured on the server.");
    response = await fetch(`${base}/chat/completions`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
      body: JSON.stringify({
        model,
        messages: messages.map(message => ({
          role: message.role,
          content: typeof message.content === "string" ? message.content : message.content.map(part => {
            if (part.type === "text") return part.text;
            throw new Error("This Cloudflare chat model does not accept image or PDF attachments. Select a multimodal OpenAI, Claude or Gemini model.");
          }).join("\n")
        })),
        stream: true,
        max_completion_tokens: 2048,
        ...(model === "@cf/zai-org/glm-4.7-flash" ? { chat_template_kwargs: { enable_thinking: true } } : {})
      }),
      signal: AbortSignal.timeout(90000)
    });
    yield* readSse(response, payload => {
      const data = payload as { choices?: Array<{ delta?: { content?: string | Array<{ text?: string }> } }> };
      const content = data.choices?.[0]?.delta?.content;
      if (typeof content === "string") return content;
      if (Array.isArray(content)) return content.map(part => part.text || "").join("");
      return null;
    }, payload => {
      const usage = (payload as { usage?: { prompt_tokens?: number; completion_tokens?: number; total_tokens?: number } }).usage;
      if (usage) onUsage?.({ inputTokens: usage.prompt_tokens, outputTokens: usage.completion_tokens, totalTokens: usage.total_tokens });
    });
    return;
  }

  if (providerId === "anthropic") {
    const key = process.env.ANTHROPIC_API_KEY;
    if (!key) throw new Error("Anthropic is not configured on the server.");
    const system = messages.find(message => message.role === "system")?.content || "";
    const conversation = messages.filter(message => message.role !== "system").map(message => ({
      role: message.role === "assistant" ? "assistant" : "user",
      content: typeof message.content === "string" ? message.content : message.content.map(part => {
        if (part.type === "text") return { type: "text", text: part.text };
        if (part.type === "image") return {
          type: "image",
          source: { type: "base64", media_type: part.mimeType, data: part.dataBase64 }
        };
        return {
          type: "document",
          title: part.name,
          source: { type: "base64", media_type: part.mimeType, data: part.dataBase64 }
        };
      })
    }));
    response = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-api-key": key, "anthropic-version": "2023-06-01" },
      body: JSON.stringify({ model, max_tokens: 2048, system, messages: conversation, stream: true }),
      signal: AbortSignal.timeout(90000)
    });
    yield* readSse(response, payload => {
      const data = payload as { type?: string; delta?: { type?: string; text?: string } };
      return data.type === "content_block_delta" && data.delta?.type === "text_delta" ? data.delta.text || null : null;
    }, payload => {
      const data = payload as { type?: string; message?: { usage?: { input_tokens?: number; output_tokens?: number } }; usage?: { output_tokens?: number } };
      if (data.type === "message_start" && data.message?.usage) onUsage?.({ inputTokens: data.message.usage.input_tokens });
      if (data.type === "message_delta" && data.usage) onUsage?.({ outputTokens: data.usage.output_tokens });
    });
    return;
  }

  const key = process.env.GOOGLE_AI_API_KEY;
  if (!key) throw new Error("Google Gemini is not configured on the server.");
  const system = messages.find(message => message.role === "system")?.content || "";
  const contents = messages.filter(message => message.role !== "system").map(message => ({
    role: message.role === "assistant" ? "model" : "user",
    parts: typeof message.content === "string" ? [{ text: message.content }] : message.content.map(part =>
      part.type === "text"
        ? { text: part.text }
        : { inlineData: { mimeType: part.mimeType, data: part.dataBase64 } }
    )
  }));
  response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:streamGenerateContent?alt=sse`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": key },
    body: JSON.stringify({
      ...(system ? { systemInstruction: { parts: [{ text: system }] } } : {}),
      contents,
      generationConfig: { maxOutputTokens: 2048 }
    }),
    signal: AbortSignal.timeout(90000)
  });
  yield* readSse(response, payload => {
    const data = payload as { candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }> };
    return data.candidates?.[0]?.content?.parts?.map(part => part.text || "").join("") || null;
  }, payload => {
    const usage = (payload as { usageMetadata?: { promptTokenCount?: number; candidatesTokenCount?: number; totalTokenCount?: number } }).usageMetadata;
    if (usage) onUsage?.({ inputTokens: usage.promptTokenCount, outputTokens: usage.candidatesTokenCount, totalTokens: usage.totalTokenCount });
  });
}
