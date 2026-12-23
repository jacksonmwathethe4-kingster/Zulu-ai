import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import bcrypt from "bcryptjs";
import { db } from "@/lib/db";
import { getCurrentUser, destroySession } from "@/lib/session";
import { consumeDistributedRateLimit } from "@/lib/distributed-rate-limit";

export const runtime = "nodejs";

const schema = z.object({
  password: z.string().min(1).max(256),
  confirmation: z.literal("DELETE MY ACCOUNT")
});

export async function POST(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sign in again before deleting your account." }, { status: 401 });

  const rate = await consumeDistributedRateLimit("account-delete:" + user.id, 3, 60 * 60 * 1000);
  if (!rate.allowed) {
    return NextResponse.json({ error: "Too many deletion attempts. Please wait before trying again." }, {
      status: 429,
      headers: { "Retry-After": String(Math.ceil(rate.retryAfterMs / 1000)) }
    });
  }

  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Enter your password and the exact confirmation phrase." }, { status: 400 });

  const account = await db.user.findUnique({ where: { id: user.id }, select: { id: true, passwordHash: true } });
  if (!account) return NextResponse.json({ error: "Account not found." }, { status: 404 });

  const passwordMatches = await bcrypt.compare(parsed.data.password, account.passwordHash);
  if (!passwordMatches) return NextResponse.json({ error: "The password is incorrect. Your account has not been changed." }, { status: 403 });

  // Delete the account first. The database cascades revoke all sessions and
  // remove user-owned rows atomically; only clear the browser cookie afterward.
  // If the database delete fails, the user's current session remains usable.
  await db.user.delete({ where: { id: user.id } });
  await destroySession();

  return NextResponse.json({ success: true, message: "Your ZULU AI account and associated data have been deleted." }, {
    headers: { "Cache-Control": "no-store" }
  });
}
