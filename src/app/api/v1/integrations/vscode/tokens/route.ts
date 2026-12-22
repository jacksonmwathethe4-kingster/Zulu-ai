import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { createPersonalAccessToken } from "@/lib/personal-access-token";
import { consumeDistributedRateLimit } from "@/lib/distributed-rate-limit";

export const runtime = "nodejs";
const deleteSchema = z.object({ id: z.string().min(1) });

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  const tokens = await db.personalAccessToken.findMany({
    where: { ownerId: user.id },
    orderBy: { createdAt: "desc" },
    select: { id: true, name: true, tokenPrefix: true, lastUsedAt: true, expiresAt: true, revokedAt: true, createdAt: true }
  });
  return NextResponse.json({ tokens });
}

export async function POST() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  const rate = await consumeDistributedRateLimit("vscode-token:" + user.id, 2, 60_000);
  if (!rate.allowed) return NextResponse.json({ error: "Wait before creating another VS Code token." }, { status: 429 });

  const { token, tokenHash, tokenPrefix } = createPersonalAccessToken();
  const now = new Date();
  const expiresAt = new Date(now.getTime() + 90 * 24 * 60 * 60 * 1000);
  await db.personalAccessToken.updateMany({
    where: { ownerId: user.id, revokedAt: null },
    data: { revokedAt: now }
  });
  const record = await db.personalAccessToken.create({
    data: { ownerId: user.id, name: "ZULU AI VS Code", tokenHash, tokenPrefix, expiresAt },
    select: { id: true, name: true, tokenPrefix: true, expiresAt: true, createdAt: true }
  });
  return NextResponse.json({
    token,
    record,
    warning: "This token is shown once. Store it in VS Code SecretStorage and do not share it."
  }, { status: 201, headers: { "Cache-Control": "no-store" } });
}

export async function DELETE(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  const parsed = deleteSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Provide a valid token ID." }, { status: 400 });
  const result = await db.personalAccessToken.updateMany({
    where: { id: parsed.data.id, ownerId: user.id, revokedAt: null },
    data: { revokedAt: new Date() }
  });
  if (!result.count) return NextResponse.json({ error: "Active token not found." }, { status: 404 });
  return NextResponse.json({ revoked: true });
}
