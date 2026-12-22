import { db } from "@/lib/db";

export type BudgetMessage = {
  role: string;
  content: string | Array<{ type?: string; text?: string; dataBase64?: string; mimeType?: string }>;
};
type ModelRate = { inputUsdPerMillion: number; outputUsdPerMillion: number };

const MODEL_RATES: Record<string, ModelRate> = {
  "@cf/zai-org/glm-4.7-flash": { inputUsdPerMillion: 0.0605, outputUsdPerMillion: 0.40 },
  "gpt-6-luna": { inputUsdPerMillion: 0.10, outputUsdPerMillion: 0.50 },
  "gpt-6.1-terra": { inputUsdPerMillion: 1, outputUsdPerMillion: 5 },
  "gpt-6.2-sol": { inputUsdPerMillion: 2, outputUsdPerMillion: 10 },
  "gpt-6.3-astra": { inputUsdPerMillion: 8, outputUsdPerMillion: 40 },
  "claude-haiku-5-5": { inputUsdPerMillion: 0.50, outputUsdPerMillion: 2.50 },
  "claude-sonnet-5-6": { inputUsdPerMillion: 2, outputUsdPerMillion: 10 },
  "claude-opus-5-6": { inputUsdPerMillion: 4, outputUsdPerMillion: 20 },
  "claude-fable-5-2": { inputUsdPerMillion: 8, outputUsdPerMillion: 40 },
  "gemini-3.5-flash-lite": { inputUsdPerMillion: 0.30, outputUsdPerMillion: 2.50 },
  "gemini-3.6-flash": { inputUsdPerMillion: 1.50, outputUsdPerMillion: 7.50 },
  "gemini-3.8-flash": { inputUsdPerMillion: 1.50, outputUsdPerMillion: 7.50 },
  "gemini-4-hydrogen": { inputUsdPerMillion: 1.50, outputUsdPerMillion: 7.50 },
  "gemini-4-neon": { inputUsdPerMillion: 3, outputUsdPerMillion: 15 },
  "gemini-4-carbon": { inputUsdPerMillion: 4, outputUsdPerMillion: 20 },
  "gemini-helium": { inputUsdPerMillion: 1.50, outputUsdPerMillion: 7.50 }
};

export const DEFAULT_DAILY_SPEND_CAP_USD = 0.25;
export const DEFAULT_MAX_OUTPUT_TOKENS = 2048;

export function getDailySpendCapUsd() {
  const configured = Number(process.env.ZULU_DAILY_SPEND_CAP_USD);
  return Number.isFinite(configured) && configured >= 0
    ? configured
    : DEFAULT_DAILY_SPEND_CAP_USD;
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

export class DailySpendLimitError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "DailySpendLimitError";
  }
}

function utcDayStart(now = new Date()) {
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
}

export async function reserveAiBudget(input: {
  ownerId: string;
  providerId: string;
  model: string;
  messages: BudgetMessage[];
  reason: string;
  maxOutputTokens?: number;
}) {
  const capUsd = getDailySpendCapUsd();
  if (capUsd <= 0) throw new DailySpendLimitError("AI requests are paused because the daily spending cap is set to $0.00.");
  const estimate = estimateAiRequestCostUsd(input);
  const dayStart = utcDayStart();

  return db.$transaction(async tx => {
    await tx.$queryRaw`SELECT pg_advisory_xact_lock(84273910)`;
    const totals = await tx.aiBudgetReservation.aggregate({
      where: { createdAt: { gte: dayStart } },
      _sum: { amountUsd: true }
    });
    const usedUsd = Number(totals._sum.amountUsd || 0);
    if (usedUsd + estimate.estimatedUsd > capUsd + 0.00000001) {
      const remaining = Math.max(0, capUsd - usedUsd);
      throw new DailySpendLimitError(
        "Daily AI spending limit reached. The cap is $" + capUsd.toFixed(2) +
        ", reserved today is $" + usedUsd.toFixed(4) +
        ", and this request is estimated at $" + estimate.estimatedUsd.toFixed(4) +
        ". Remaining budget: $" + remaining.toFixed(4) + ". Resets at 00:00 UTC."
      );
    }
    return tx.aiBudgetReservation.create({
      data: {
        ownerId: input.ownerId,
        providerId: input.providerId,
        model: input.model,
        reason: input.reason.slice(0, 80),
        amountUsd: estimate.estimatedUsd.toFixed(8),
        status: "reserved"
      }
    });
  }, { isolationLevel: "Serializable" });
}

export async function reserveFlatAiBudget(input: {
  ownerId: string;
  providerId: string;
  model: string;
  reason: string;
  amountUsd: number;
}) {
  const capUsd = getDailySpendCapUsd();
  if (capUsd <= 0) throw new DailySpendLimitError("AI requests are paused because the daily spending cap is set to $0.00.");
  if (!Number.isFinite(input.amountUsd) || input.amountUsd <= 0) throw new Error("Invalid AI budget estimate.");
  const dayStart = utcDayStart();
  return db.$transaction(async tx => {
    await tx.$queryRaw`SELECT pg_advisory_xact_lock(84273910)`;
    const totals = await tx.aiBudgetReservation.aggregate({ where: { createdAt: { gte: dayStart } }, _sum: { amountUsd: true } });
    const usedUsd = Number(totals._sum.amountUsd || 0);
    if (usedUsd + input.amountUsd > capUsd + 0.00000001) {
      throw new DailySpendLimitError("Daily AI spending limit reached. Remaining budget is $" + Math.max(0, capUsd - usedUsd).toFixed(4) + "; this image request reserves $" + input.amountUsd.toFixed(4) + ". Resets at 00:00 UTC.");
    }
    return tx.aiBudgetReservation.create({
      data: { ownerId: input.ownerId, providerId: input.providerId, model: input.model, reason: input.reason.slice(0, 80), amountUsd: input.amountUsd.toFixed(8), status: "reserved" }
    });
  }, { isolationLevel: "Serializable" });
}

export async function settleAiBudgetReservation(id: string) {
  await db.aiBudgetReservation.update({ where: { id }, data: { status: "settled", settledAt: new Date() } }).catch(() => undefined);
}

export async function withAiBudget<T>(
  input: {
    ownerId: string;
    providerId: string;
    model: string;
    messages: BudgetMessage[];
    reason: string;
    maxOutputTokens?: number;
  },
  operation: () => Promise<T>
): Promise<T> {
  const reservation = await reserveAiBudget(input);
  const result = await operation();
  await settleAiBudgetReservation(reservation.id);
  return result;
}

export async function withFlatAiBudget<T>(
  input: {
    ownerId: string;
    providerId: string;
    model: string;
    reason: string;
    amountUsd: number;
  },
  operation: () => Promise<T>
): Promise<T> {
  const reservation = await reserveFlatAiBudget(input);
  const result = await operation();
  await settleAiBudgetReservation(reservation.id);
  return result;
}
