import { NextResponse } from "next/server";
import { getProviderCatalogue, resolveProvider } from "@/lib/ai-providers";
export const runtime = "nodejs";

export async function GET() {
  const providers = getProviderCatalogue().map(provider => ({
    ...provider,
    status: provider.configured ? "configured" : "not_configured"
  }));
  const active = resolveProvider();
  return NextResponse.json({
    configured: Boolean(active),
    provider: active?.name || "No provider configured",
    model: active?.defaultModel || null,
    providers
  }, { headers: { "Cache-Control": "no-store" } });
}
