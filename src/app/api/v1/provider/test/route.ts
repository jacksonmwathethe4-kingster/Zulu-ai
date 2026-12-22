import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/session";
import { getProviderCatalogue, generateWithProvider, type ProviderId } from "@/lib/ai-providers";
export const runtime = "nodejs";

const schema = z.object({ providerId: z.enum(["cloudflare", "openai", "anthropic", "google"]) });

export async function POST(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Choose a valid provider." }, { status: 400 });
  const provider = getProviderCatalogue().find(item => item.id === parsed.data.providerId);
  if (!provider?.configured) {
    return NextResponse.json({ error: "This provider has no server-side key configured." }, { status: 503 });
  }
  try {
    const reply = await generateWithProvider({
      providerId: provider.id as ProviderId,
      model: provider.defaultModel,
      messages: [{ role: "user", content: "Reply with exactly these two words: ZULU READY" }]
    });
    return NextResponse.json({
      status: "working",
      provider: provider.name,
      model: provider.defaultModel,
      reply
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Provider test failed.";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
