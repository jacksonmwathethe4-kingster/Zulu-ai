import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/session";
import { db } from "@/lib/db";
import { consumeDistributedRateLimit } from "@/lib/distributed-rate-limit";
import { generateWithProvider, getProviderCatalogue, type ProviderId } from "@/lib/ai-providers";
import { withAiBudget } from "@/lib/ai-budget";
export const runtime = "nodejs";

const schema = z.object({
  prompt: z.string().trim().min(1).max(3000),
  providerIds: z.array(z.enum(["cloudflare", "openai", "anthropic", "google"])).min(2).max(4)
});

export async function POST(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  const rate = await consumeDistributedRateLimit("provider-compare:" + user.id, 3, 60_000);
  if (!rate.allowed) return NextResponse.json({ error: "Request limit reached. Try again in a minute." }, { status: 429, headers: { "Retry-After": String(Math.ceil(rate.retryAfterMs / 1000)) } });
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Provide a prompt and select at least two providers." }, { status: 400 });

  const catalogue = getProviderCatalogue();
  const uniqueIds = [...new Set(parsed.data.providerIds)];
  if (uniqueIds.length < 2) return NextResponse.json({ error: "Select at least two different providers." }, { status: 400 });
  const selected = uniqueIds.map(id => catalogue.find(provider => provider.id === id)!);
  const unavailable = selected.filter(provider => !provider?.configured);
  if (unavailable.length) {
    return NextResponse.json({ error: "Not configured: " + unavailable.map(provider => provider.name).join(", ") }, { status: 503 });
  }
  const verification = await db.providerVerification.findMany({
    where: { providerId: { in: uniqueIds }, status: "verified" },
    select: { providerId: true }
  });
  const verifiedIds = new Set(verification.map(item => item.providerId));
  const unverified = selected.filter(provider => !verifiedIds.has(provider.id));
  if (unverified.length) {
    return NextResponse.json({ error: "Run a successful live connection test first: " + unverified.map(provider => provider.name).join(", ") }, { status: 409 });
  }

  const results = await Promise.all(selected.map(async provider => {
    const started = Date.now();
    try {
      const messages = [
        { role: "system", content: "You are responding in a model comparison. Answer the user's request directly, accurately, and concisely. Do not claim to have tools or sources you do not have." },
        { role: "user", content: parsed.data.prompt }
      ];
      const answer = await withAiBudget({
        ownerId: user.id,
        providerId: provider.id,
        model: provider.defaultModel,
        messages,
        reason: "model-compare"
      }, () => generateWithProvider({
        providerId: provider.id as ProviderId,
        model: provider.defaultModel,
        messages
      }));
      return { providerId: provider.id, provider: provider.name, model: provider.defaultModel, status: "success", answer, durationMs: Date.now() - started };
    } catch (error) {
      return { providerId: provider.id, provider: provider.name, model: provider.defaultModel, status: "error", error: error instanceof Error ? error.message : "Provider request failed.", durationMs: Date.now() - started };
    }
  }));
  return NextResponse.json({ results, completed: results.filter(result => result.status === "success").length });
}
