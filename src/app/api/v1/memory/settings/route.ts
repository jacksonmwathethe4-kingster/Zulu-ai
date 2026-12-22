import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
export const runtime = "nodejs";
const schema = z.object({ enabled: z.boolean() });
export async function POST(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Choose whether memory is enabled." }, { status: 400 });
  await db.user.update({ where: { id: user.id }, data: { memoryEnabled: parsed.data.enabled } });
  return NextResponse.json({ enabled: parsed.data.enabled });
}
