import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/session";
import { consumeDistributedRateLimit } from "@/lib/distributed-rate-limit";
import { withFlatAiBudget } from "@/lib/ai-budget";

export const runtime = "nodejs";
export const maxDuration = 120;

const schema = z.object({
  prompt: z.string().trim().min(5).max(2048)
});

function imageGenerationEnabled() {
  // This must be enabled server-side by the account owner after checking billing.
  return process.env.ZULU_IMAGE_GENERATION_ENABLED === "true";
}

export async function GET() {
  return NextResponse.json({
    enabled: imageGenerationEnabled(),
    message: imageGenerationEnabled()
      ? "Image generation is enabled by the account owner."
      : "Image generation is paused until the account owner verifies the Cloudflare plan and explicitly enables it."
  }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  if (!imageGenerationEnabled()) {
    return NextResponse.json({ error: "Image generation is paused until the account owner verifies the Cloudflare plan and explicitly enables it. No image request was sent." }, { status: 503 });
  }

  const rate = await consumeDistributedRateLimit("image-generate:" + user.id, 2, 60_000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Image generation is limited to 2 requests per minute. Please wait and try again." },
      { status: 429, headers: { "Retry-After": String(Math.ceil(rate.retryAfterMs / 1000)) } }
    );
  }

  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Describe an image in 5–2048 characters." }, { status: 400 });
  }

  const accountId = process.env.CLOUDFLARE_ACCOUNT_ID;
  const token = process.env.CLOUDFLARE_API_TOKEN;
  if (!accountId || !token) {
    return NextResponse.json({ error: "Cloudflare Workers AI is not configured on the server." }, { status: 503 });
  }

  try {
    const response = await withFlatAiBudget({
      ownerId: user.id,
      providerId: "cloudflare",
      model: "@cf/black-forest-labs/flux-1-schnell",
      reason: "image-generation",
      amountUsd: 0.0005
    }, () => fetch(
      `https://api.cloudflare.com/client/v4/accounts/${accountId}/ai/run/@cf/black-forest-labs/flux-1-schnell`,
      {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${token}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ prompt: parsed.data.prompt, steps: 4 }),
        signal: AbortSignal.timeout(110_000)
      }
    ));

    if (!response.ok) {
      // Never forward provider response bodies; they may contain internal diagnostics.
      return NextResponse.json(
        { error: response.status === 401 || response.status === 403
          ? "The Cloudflare token does not have permission to run image models."
          : response.status === 429
            ? "The image provider is temporarily rate-limited. Try again later."
            : "Cloudflare could not generate this image. Check Workers AI availability and account limits." },
        { status: response.status === 429 ? 429 : 502 }
      );
    }

    const payload = await response.json() as {
      success?: boolean;
      result?: { image?: string };
    };
    const image = payload.result?.image;
    if (!payload.success || typeof image !== "string" || !image.length || image.length > 18_000_000) {
      return NextResponse.json({ error: "The image provider returned no usable image." }, { status: 502 });
    }

    return NextResponse.json({
      imageDataUrl: `data:image/jpeg;base64,${image}`,
      model: "@cf/black-forest-labs/flux-1-schnell",
      provider: "Cloudflare Workers AI"
    }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    const timedOut = error instanceof Error && error.name === "TimeoutError";
    return NextResponse.json(
      { error: timedOut ? "Image generation took too long. Please try again." : "Image generation is temporarily unavailable." },
      { status: 502 }
    );
  }
}
