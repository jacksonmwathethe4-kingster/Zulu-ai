import { NextResponse } from "next/server";
export const runtime = "nodejs";
export async function GET() {
  const cloudflareReady = Boolean(process.env.CLOUDFLARE_ACCOUNT_ID && process.env.CLOUDFLARE_API_TOKEN);
  const baseUrl = cloudflareReady
    ? "Cloudflare Workers AI"
    : process.env.AI_BASE_URL || "OpenAI-compatible default";
  const keyConfigured = Boolean(process.env.CLOUDFLARE_API_TOKEN || process.env.AI_API_KEY);
  const model = process.env.AI_MODEL || (cloudflareReady ? "@cf/zai-org/glm-4.7-flash" : null);
  const modelConfigured = Boolean(model);
  return NextResponse.json({
    configured: keyConfigured && modelConfigured && (cloudflareReady || Boolean(process.env.AI_BASE_URL || process.env.AI_API_KEY)),
    provider: baseUrl,
    model,
    checks: {
      apiKey: keyConfigured ? "configured" : "missing",
      accountId: cloudflareReady ? "configured" : "missing",
      model: modelConfigured ? "configured" : "missing"
    }
  }, { headers: { "Cache-Control": "no-store" } });
}
