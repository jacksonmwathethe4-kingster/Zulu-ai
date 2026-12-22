import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/session";
export const runtime = "nodejs";
export async function POST() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  const accountId = process.env.CLOUDFLARE_ACCOUNT_ID;
  const token = process.env.CLOUDFLARE_API_TOKEN;
  if (!accountId || !token) {
    return NextResponse.json({ error: "Cloudflare Workers AI account ID and token are not configured." }, { status: 503 });
  }
  const model = process.env.AI_MODEL || "@cf/zai-org/glm-4.7-flash";
  try {
    const response = await fetch(`https://api.cloudflare.com/client/v4/accounts/${accountId}/ai/v1/chat/completions`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({
        model,
        messages: [{ role: "user", content: "Reply with exactly these two words: ZULU READY" }],
        stream: false,
        max_completion_tokens: 64,
        chat_template_kwargs: { enable_thinking: false },
        temperature: 0
      }),
      signal: AbortSignal.timeout(30000)
    });
    if (!response.ok) {
      return NextResponse.json({ error: "Cloudflare rejected the test request. Check token permissions, model availability and free-tier quota." }, { status: 502 });
    }
    const data = await response.json();
    const reply = data.choices?.[0]?.message?.content;
    if (typeof reply !== "string" || !reply.trim()) {
      return NextResponse.json({ error: "The model returned no text. The connection is not verified." }, { status: 502 });
    }
    return NextResponse.json({ status: "working", provider: "Cloudflare Workers AI", model, reply: reply.trim() });
  } catch {
    return NextResponse.json({ error: "Could not reach Cloudflare Workers AI. Try again later." }, { status: 502 });
  }
}
