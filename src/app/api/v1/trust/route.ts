import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { getProviderCatalogue } from "@/lib/ai-providers";
import { consumeDistributedRateLimit } from "@/lib/distributed-rate-limit";

export const runtime = "nodejs";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });

  const rate = await consumeDistributedRateLimit("trust-panel:" + user.id, 20, 60_000);
  if (!rate.allowed) return NextResponse.json({ error: "Please wait before refreshing the Trust Panel." }, { status: 429 });

  const [database, account, github, verifications] = await Promise.all([
    db.$queryRaw<Array<{ ok: number }>>`SELECT 1 AS ok`.then(() => "connected").catch(() => "unavailable"),
    db.user.findUnique({ where: { id: user.id }, select: { memoryEnabled: true } }),
    db.gitHubConnection.findUnique({
      where: { ownerId: user.id },
      select: { login: true, selectedRepoFullName: true, selectedRepoDefaultBranch: true, updatedAt: true }
    }),
    db.providerVerification.findMany({ select: { providerId: true, status: true, verifiedAt: true, lastCheckedAt: true } })
  ]);

  const providers = getProviderCatalogue().map(provider => ({
    id: provider.id,
    name: provider.name,
    configured: provider.configured,
    model: provider.defaultModel,
    status: !provider.configured ? "disconnected" : verifications.find(item => item.providerId === provider.id)?.status === "verified" ? "verified" : verifications.find(item => item.providerId === provider.id)?.status === "unavailable" ? "unavailable" : "configured",
    verifiedAt: verifications.find(item => item.providerId === provider.id)?.verifiedAt?.toISOString() || null,
    lastCheckedAt: verifications.find(item => item.providerId === provider.id)?.lastCheckedAt?.toISOString() || null
  }));

  return NextResponse.json({
    checkedAt: new Date().toISOString(),
    database,
    memoryEnabled: Boolean(account?.memoryEnabled),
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
