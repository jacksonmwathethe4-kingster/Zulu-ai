import { NextResponse } from "next/server";
import { getProviderCatalogue, resolveProvider } from "@/lib/ai-providers";
export const runtime = "nodejs";

export async function GET() {
  const catalogue = getProviderCatalogue();
  const providers = catalogue.map(provider => ({
    ...provider,
    status: provider.configured ? "configured" : "not_configured"
  }));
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
