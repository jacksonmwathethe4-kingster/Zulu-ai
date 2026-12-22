import { NextResponse } from "next/server";
export const runtime = "nodejs";
export async function GET() {
  const baseUrl = process.env.AI_BASE_URL || "https://api.openai.com/v1";
  const modelConfigured = Boolean(process.env.AI_MODEL);
  const keyConfigured = Boolean(process.env.AI_API_KEY);
  return NextResponse.json({
    configured: keyConfigured && modelConfigured,
    provider: baseUrl.includes("openai.com") ? "OpenAI-compatible" : "Custom OpenAI-compatible provider",
    model: process.env.AI_MODEL || null,
    checks: {
      apiKey: keyConfigured ? "configured" : "missing",
      model: modelConfigured ? "configured" : "missing",
      baseUrl: "configured"
    }
  }, { headers: { "Cache-Control": "no-store" } });
}
