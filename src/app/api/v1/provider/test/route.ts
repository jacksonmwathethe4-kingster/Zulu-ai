import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/session";
import { db } from "@/lib/db";
import { consumeDistributedRateLimit } from "@/lib/distributed-rate-limit";
import { getProviderCatalogue, generateWithProvider, type ProviderId } from "@/lib/ai-providers";
import { withAiBudget, DailySpendLimitError } from "@/lib/ai-budget";
export const runtime = "nodejs";

const schema = z.object({ providerId: z.enum(["cloudflare", "openai", "anthropic", "google"]) });

export async function POST(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  const rate = await consumeDistributedRateLimit("provider-test:" + user.id, 2, 60_000);
  if (!rate.allowed) return NextResponse.json({ error: "Provider tests are limited to 2 per minute." }, { status: 429, headers: { "Retry-After": String(Math.ceil(rate.retryAfterMs / 1000)) } });
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Choose a valid provider." }, { status: 400 });
  const provider = getProviderCatalogue().find(item => item.id === parsed.data.providerId);
  if (!provider?.configured) {
    return NextResponse.json({ error: "This provider has no server-side key configured." }, { status: 503 });
  }
  const started = Date.now();
  const checkedAt = new Date();
  try {
    const messages = [{ role: "user", content: "Reply with exactly these two words: ZULU READY" }];
    const reply = await withAiBudget({
      ownerId: user.id,
      providerId: provider.id,
      model: provider.defaultModel,
      messages,
      reason: "provider-connection-test"
    }, () => generateWithProvider({
      providerId: provider.id as ProviderId,
      model: provider.defaultModel,
      messages
    }));
    const latencyMs = Date.now() - started;
    const verification = await db.providerVerification.upsert({
      where: { providerId: provider.id },
      create: { providerId: provider.id, status: "verified", model: provider.defaultModel, verifiedAt: checkedAt, lastCheckedAt: checkedAt, latencyMs, lastError: null },
      update: { status: "verified", model: provider.defaultModel, verifiedAt: checkedAt, lastCheckedAt: checkedAt, latencyMs, lastError: null }
    });
    return NextResponse.json({
      status: "verified",
      provider: provider.name,
      model: provider.defaultModel,
      reply,
      latencyMs,
      verifiedAt: verification.verifiedAt?.toISOString() || checkedAt.toISOString()
    });
  } catch (error) {
    const latencyMs = Date.now() - started;
    const failure = error instanceof Error ? error.message : "Provider request failed.";
    try {
      await db.providerVerification.upsert({
        where: { providerId: provider.id },
        create: { providerId: provider.id, status: "unavailable", model: provider.defaultModel, verifiedAt: null, lastCheckedAt: checkedAt, latencyMs, lastError: "Provider request failed." },
        update: { status: "unavailable", model: provider.defaultModel, verifiedAt: null, lastCheckedAt: checkedAt, latencyMs, lastError: "Provider request failed." }
      });
    } catch {
      // Keep the public response generic if verification persistence is unavailable.
    }
    return NextResponse.json({ error: failure, status: "unavailable", provider: provider.name, model: provider.defaultModel, lastCheckedAt: checkedAt.toISOString() }, { status: 502 });
  }
}
