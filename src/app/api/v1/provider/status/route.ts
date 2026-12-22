import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getProviderCatalogue, resolveProvider } from "@/lib/ai-providers";
export const runtime = "nodejs";

export async function GET() {
  const catalogue = getProviderCatalogue();
  let checks: Array<{ providerId: string; status: string; verifiedAt: Date | null; lastCheckedAt: Date; model: string; latencyMs: number | null }> = [];
  try {
    checks = await db.providerVerification.findMany({
      select: { providerId: true, status: true, verifiedAt: true, lastCheckedAt: true, model: true, latencyMs: true }
    });
  } catch {
    // A failed database lookup must never be represented as a verified provider.
    checks = [];
  }
  const providers = catalogue.map(provider => {
    const verification = checks.find(item => item.providerId === provider.id);
    const status = !provider.configured
      ? "disconnected"
      : verification?.status === "verified"
        ? "verified"
        : verification?.status === "unavailable"
          ? "unavailable"
          : "configured";
    return {
      ...provider,
      status,
      verificationStatus: status,
      verifiedAt: status === "verified" ? verification?.verifiedAt?.toISOString() || null : null,
      lastCheckedAt: verification?.lastCheckedAt?.toISOString() || null,
      testedModel: verification?.model || null,
      latencyMs: verification?.latencyMs ?? null
    };
  });
  const active = resolveProvider();
  const cloudflare = catalogue.find(provider => provider.id === "cloudflare");
  return NextResponse.json({
    configured: Boolean(active),
    provider: active?.name || "No provider configured",
    model: active?.defaultModel || null,
    checks: {
      apiKey: cloudflare?.configured ? "configured" : "missing",
      accountId: process.env.CLOUDFLARE_ACCOUNT_ID ? "configured" : "missing",
      model: cloudflare?.defaultModel ? "configured" : "missing"
    },
    providers
  }, { headers: { "Cache-Control": "no-store" } });
}
