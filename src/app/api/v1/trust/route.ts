import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { getProviderCatalogue } from "@/lib/ai-providers";
import { consumeDistributedRateLimit } from "@/lib/distributed-rate-limit";
import { getDailySpendCapUsd } from "@/lib/ai-budget";

export const runtime = "nodejs";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });

  const rate = await consumeDistributedRateLimit("trust-panel:" + user.id, 20, 60_000);
  if (!rate.allowed) return NextResponse.json({ error: "Please wait before refreshing the Trust Panel." }, { status: 429 });

  const databaseStarted = Date.now();
  const usageSince = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  const [databaseResult, account, github, verifications, usageSummary, recentUsage, budgetSummary, recentReservations] = await Promise.all([
    db.$queryRaw<Array<{ ok: number }>>`SELECT 1 AS ok`.then(() => ({ status: "connected" as const, latencyMs: Date.now() - databaseStarted })).catch(() => ({ status: "unavailable" as const, latencyMs: Date.now() - databaseStarted })),
    db.user.findUnique({ where: { id: user.id }, select: { memoryEnabled: true } }),
    db.gitHubConnection.findUnique({
      where: { ownerId: user.id },
      select: { login: true, selectedRepoFullName: true, selectedRepoDefaultBranch: true, updatedAt: true }
    }),
    db.providerVerification.findMany({ select: { providerId: true, status: true, verifiedAt: true, lastCheckedAt: true, latencyMs: true, model: true } }),
    db.aiUsageEvent.aggregate({
      where: { ownerId: user.id, createdAt: { gte: usageSince } },
      _count: { _all: true },
      _sum: { inputTokens: true, outputTokens: true, totalTokens: true, estimatedCostUsd: true }
    }),
    db.aiUsageEvent.findMany({
      where: { ownerId: user.id, createdAt: { gte: usageSince } },
      orderBy: { createdAt: "desc" },
      take: 8,
      select: { providerId: true, model: true, inputTokens: true, outputTokens: true, totalTokens: true, latencyMs: true, estimatedCostUsd: true, fallbackFrom: true, toolsUsed: true, sourcesCount: true, createdAt: true }
    }),
    db.aiBudgetReservation.aggregate({
      where: { ownerId: user.id, createdAt: { gte: usageSince } },
      _sum: { amountUsd: true },
      _count: { _all: true }
    }),
    db.aiBudgetReservation.findMany({
      where: { ownerId: user.id, createdAt: { gte: usageSince } },
      orderBy: { createdAt: "desc" },
      take: 8,
      select: { providerId: true, model: true, reason: true, amountUsd: true, status: true, createdAt: true }
    })
  ]);

  const providers = getProviderCatalogue().map(provider => ({
    id: provider.id,
    name: provider.name,
    configured: provider.configured,
    model: provider.defaultModel,
    status: !provider.configured ? "disconnected" : verifications.find(item => item.providerId === provider.id)?.status === "verified" ? "verified" : verifications.find(item => item.providerId === provider.id)?.status === "unavailable" ? "unavailable" : "configured",
    latencyMs: verifications.find(item => item.providerId === provider.id)?.latencyMs ?? null,
    testedModel: verifications.find(item => item.providerId === provider.id)?.model || null,
    verifiedAt: verifications.find(item => item.providerId === provider.id)?.verifiedAt?.toISOString() || null,
    lastCheckedAt: verifications.find(item => item.providerId === provider.id)?.lastCheckedAt?.toISOString() || null
  }));

  return NextResponse.json({
    checkedAt: new Date().toISOString(),
    app: "online",
    database: databaseResult.status,
    databaseLatencyMs: databaseResult.latencyMs,
    memoryEnabled: Boolean(account?.memoryEnabled),
    usage: {
      windowDays: 30,
      requests: usageSummary._count._all,
      inputTokens: usageSummary._sum.inputTokens,
      outputTokens: usageSummary._sum.outputTokens,
      totalTokens: usageSummary._sum.totalTokens,
      estimatedCostUsd: usageSummary._sum.estimatedCostUsd,
      recent: recentUsage
    },
    budget: {
      dailyCapUsd: getDailySpendCapUsd(),
      reservedUsd: Number(budgetSummary._sum.amountUsd || 0),
      requests: budgetSummary._count._all,
      recent: recentReservations
    },
    github: github ? {
      connected: true,
      login: github.login,
      repository: github.selectedRepoFullName,
      branch: github.selectedRepoDefaultBranch,
      updatedAt: github.updatedAt
    } : { connected: false, login: null, repository: null, branch: null },
    providers
  }, { headers: { "Cache-Control": "no-store" } });
}
