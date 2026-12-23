export type BudgetMessage = {
  role: string;
  content: string | Array<{ type?: string; text?: string; dataBase64?: string; mimeType?: string }>;
};
type ModelRate = { inputUsdPerMillion: number; outputUsdPerMillion: number };

const MODEL_RATES: Record<string, ModelRate> = {
  "@cf/zai-org/glm-4.7-flash": { inputUsdPerMillion: 0.0605, outputUsdPerMillion: 0.40 },
  "@cf/google/gemma-4-26b-a4b-it": { inputUsdPerMillion: 0.10, outputUsdPerMillion: 0.30 }
};

// Cloudflare Workers AI Free includes 10,000 neurons/day. ZULU deliberately
// caps its own estimated usage at half that allowance, leaving room for other
// account activity. At $0.011 per 1,000 neurons, 5,000 neurons = $0.055.
export const FREE_MODE_DAILY_CAP_USD = 0.055;
export const DEFAULT_DAILY_SPEND_CAP_USD = FREE_MODE_DAILY_CAP_USD;
export const DEFAULT_MAX_OUTPUT_TOKENS = 2048;

export function getDailySpendCapUsd() {
  const configured = Number(process.env.ZULU_DAILY_SPEND_CAP_USD);
  const requested = Number.isFinite(configured) && configured >= 0
    ? configured
    : DEFAULT_DAILY_SPEND_CAP_USD;
  return Math.min(requested, FREE_MODE_DAILY_CAP_USD);
}

export function estimateInputTokens(messages: BudgetMessage[]) {
  let tokens = 0;
  for (const message of messages) {
    if (typeof message.content === "string") {
      tokens += Math.ceil(message.content.length / 3);
      continue;
    }
    for (const part of message.content) {
      if (part.type === "text") tokens += Math.ceil((part.text || "").length / 3);
      else if (part.type === "image") tokens += 16_384;
      else if (part.type === "document") {
        const bytes = Math.ceil((part.dataBase64?.length || 0) * 0.75);
        tokens += Math.max(5_000, Math.ceil(bytes / 25));
      }
    }
  }
  return Math.ceil(tokens * 1.15);
}

export function estimateAiRequestCostUsd(input: {
  providerId: string;
  model: string;
  messages: BudgetMessage[];
  maxOutputTokens?: number;
}) {
  const rate = MODEL_RATES[input.model];
  if (!rate) throw new Error("No verified cost rate is configured for " + input.model + ". The daily spend guard blocked this request.");
  const inputTokens = estimateInputTokens(input.messages);
  const outputTokens = input.maxOutputTokens ?? DEFAULT_MAX_OUTPUT_TOKENS;
  const estimated = (inputTokens * rate.inputUsdPerMillion + outputTokens * rate.outputUsdPerMillion) / 1_000_000;
  return { inputTokens, outputTokens, estimatedUsd: Math.max(0.000001, estimated) };
}
