import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { getDailySpendCapUsd } from "@/lib/ai-budget";

export const runtime = "nodejs";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });

  const now = new Date();
  const dayStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  const resetAt = new Date(dayStart.getTime() + 24 * 60 * 60 * 1000);
  const [totals, globalTotals] = await Promise.all([
    db.aiBudgetReservation.aggregate({
      where: { ownerId: user.id, createdAt: { gte: dayStart } },
      _sum: { amountUsd: true },
      _count: { _all: true }
    }),
    db.aiBudgetReservation.aggregate({
      where: { createdAt: { gte: dayStart } },
      _sum: { amountUsd: true },
      _count: { _all: true }
    })
  ]);
  return NextResponse.json({
    dailyCapUsd: getDailySpendCapUsd(),
    reservedUsd: Number(totals._sum.amountUsd || 0),
    globalReservedUsd: Number(globalTotals._sum.amountUsd || 0),
    requests: totals._count._all,
    globalRequests: globalTotals._count._all,
    resetAt: resetAt.toISOString(),
    timezone: "UTC",
    capSource: "ZULU_DAILY_SPEND_CAP_USD"
  });
}
