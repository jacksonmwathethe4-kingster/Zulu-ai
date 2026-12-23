import { db } from "@/lib/db";

export { estimateAiRequestCostUsd, estimateInputTokens, getDailySpendCapUsd } from "./ai-budget-estimates";
import { estimateAiRequestCostUsd, getDailySpendCapUsd, type BudgetMessage } from "./ai-budget-estimates";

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
    // The advisory-lock function returns PostgreSQL VOID. Do not expose that
    // value to Prisma's raw-result deserializer; return a supported boolean instead.
    await tx.$queryRaw`WITH lock_acquired AS MATERIALIZED (
      SELECT pg_advisory_xact_lock(84273910)
    )
    SELECT TRUE AS locked FROM lock_acquired`;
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
    // The advisory-lock function returns PostgreSQL VOID. Do not expose that
    // value to Prisma's raw-result deserializer; return a supported boolean instead.
    await tx.$queryRaw`WITH lock_acquired AS MATERIALIZED (
      SELECT pg_advisory_xact_lock(84273910)
    )
    SELECT TRUE AS locked FROM lock_acquired`;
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
  try {
    return await operation();
  } finally {
    // A failed provider call may still have consumed input tokens. Settle the
    // reservation conservatively so it cannot remain orphaned for the day.
    await settleAiBudgetReservation(reservation.id);
  }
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
  try {
    return await operation();
  } finally {
    // Keep failed image/provider operations from leaving an orphaned reservation.
    await settleAiBudgetReservation(reservation.id);
  }
}
